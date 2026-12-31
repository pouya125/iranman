import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const app=express(), prisma=new PrismaClient();
const PORT=Number(process.env.PORT||4000), JWT_SECRET=process.env.JWT_SECRET;
if(!JWT_SECRET) console.warn('JWT_SECRET is not configured');
app.use(helmet({crossOriginResourcePolicy:false}));
const allowedOrigins=(process.env.FRONTEND_ORIGIN||'').split(',').map(x=>x.trim()).filter(Boolean);\napp.use(cors({origin:(origin,cb)=>{if(!origin||allowedOrigins.includes(origin))return cb(null,true);cb(new Error('CORS origin not allowed'))},credentials:true}));
app.use(express.json({limit:'100kb'})); app.use(cookieParser());
app.use(rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}));
const idSchema=z.string().regex(/^\d{10}$/,'کد ملی باید ۱۰ رقم باشد');
const personSchema=z.object({nationalId:idSchema,fullName:z.string().trim().min(3).max(120),age:z.coerce.number().int().min(1).max(120),phone:z.string().trim().min(10).max(20),address:z.string().trim().min(8).max(400),email:z.string().email().max(160)});
const hashId=v=>crypto.createHash('sha256').update(v+String(process.env.NATIONAL_ID_ENCRYPTION_KEY||'')).digest('hex');
function encrypt(v){const key=Buffer.from(process.env.NATIONAL_ID_ENCRYPTION_KEY||'','hex');if(key.length!==32)throw new Error('NATIONAL_ID_ENCRYPTION_KEY must be 32 bytes hex');const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);const data=Buffer.concat([c.update(v,'utf8'),c.final()]);return [iv,c.getAuthTag(),data].map(x=>x.toString('base64')).join('.')}
function token(payload){return jwt.sign(payload,JWT_SECRET,{expiresIn:'8h',issuer:'fire-shiraz-volunteers'})}
function auth(roles=[]){return (req,res,next)=>{try{const raw=req.cookies.session;const p=jwt.verify(raw,JWT_SECRET,{issuer:'fire-shiraz-volunteers'});if(roles.length&&!roles.includes(p.role))return res.status(403).json({error:'دسترسی مجاز نیست'});req.auth=p;next()}catch{return res.status(401).json({error:'نشست معتبر نیست'})}}}
function publicVolunteer(v){return {id:v.id,fullName:v.fullName,age:v.age,phone:v.phone,address:v.address,category:v.category,status:v.status,membershipNo:v.membershipNo,createdAt:v.createdAt,nationalIdLast4:'••••'+v.nationalIdCipher.slice(-4)}}
app.get('/api/health',(_,res)=>res.json({ok:true,service:'fire-shiraz-volunteers'}));
app.post('/api/public/volunteers',async(req,res)=>{try{const d=personSchema.parse(req.body),nationalIdHash=hashId(d.nationalId);if(await prisma.volunteer.findUnique({where:{nationalIdHash}}))return res.status(409).json({error:'این کد ملی قبلاً ثبت شده است'});if(await prisma.user.findUnique({where:{email:d.email.toLowerCase()}}))return res.status(409).json({error:'این ایمیل قبلاً ثبت شده است'});const password=crypto.randomBytes(9).toString('base64url');const user=await prisma.user.create({data:{email:d.email.toLowerCase(),passwordHash:await bcrypt.hash(password,12),volunteer:{create:{nationalIdHash,nationalIdCipher:encrypt(d.nationalId),fullName:d.fullName,age:d.age,phone:d.phone,address:d.address,category:d.age<15?'YOUTH':'VOLUNTEER'}}},include:{volunteer:true}});res.status(201).json({id:user.volunteer.id,status:'PENDING',message:'درخواست ثبت شد و پس از تأیید مدیر فعال می‌شود.'})}catch(e){res.status(400).json({error:e.issues?.[0]?.message||e.message||'اطلاعات نامعتبر است'})}});
app.post('/api/auth/login',async(req,res)=>{try{const email=z.string().email().parse(req.body.email).toLowerCase(),password=z.string().min(8).parse(req.body.password);let p;if(email===process.env.ADMIN_EMAIL?.toLowerCase()&&password===process.env.ADMIN_PASSWORD)p={id:'admin',role:'ADMIN',email};else{const u=await prisma.user.findUnique({where:{email},include:{volunteer:true}});if(!u||!(await bcrypt.compare(password,u.passwordHash))||u.role!=='VOLUNTEER'||u.volunteer?.status!=='APPROVED')return res.status(401).json({error:'ایمیل/رمز نادرست یا حساب هنوز تأیید نشده است'});p={id:u.id,role:u.role,email,volunteerId:u.volunteer.id}}const t=token(p);res.cookie('session',t,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:8*3600000});res.json({user:{email,role:p.role,volunteerId:p.volunteerId||null}})}catch(e){res.status(400).json({error:'ورود نامعتبر است'})}});
app.post('/api/auth/logout',(req,res)=>{res.clearCookie('session');res.status(204).end()});
app.get('/api/admin/volunteers',auth(['ADMIN']),async(req,res)=>{const q=String(req.query.q||'').trim();const rows=await prisma.volunteer.findMany({where:q?{OR:[{fullName:{contains:q,mode:'insensitive'}},{phone:{contains:q}},{membershipNo:{contains:q}}]}:{},orderBy:{createdAt:'desc'}});res.json({volunteers:rows.map(publicVolunteer)})});
app.patch('/api/admin/volunteers/:id/status',auth(['ADMIN']),async(req,res)=>{const status=z.enum(['APPROVED','REJECTED','SUSPENDED','PENDING']).parse(req.body.status);const v=await prisma.volunteer.update({where:{id:req.params.id},data:{status,approvedAt:status==='APPROVED'?new Date():null}});if(status==='APPROVED'&&!v.membershipNo)await prisma.volunteer.update({where:{id:v.id},data:{membershipNo:'SHZ-'+new Date().getFullYear()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase()}});res.json({volunteer:publicVolunteer(await prisma.volunteer.findUnique({where:{id:v.id}}))})});
app.post('/api/admin/volunteers/:id/membership-card',auth(['ADMIN']),async(req,res)=>{const v=await prisma.volunteer.findUnique({where:{id:req.params.id}});if(!v||v.status!=='APPROVED')return res.status(400).json({error:'داوطلب باید ابتدا تأیید شود'});const membershipNo=v.membershipNo||('SHZ-'+new Date().getFullYear()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase());const out=await prisma.volunteer.update({where:{id:v.id},data:{membershipNo}});res.json({membershipNo:out.membershipNo,fullName:out.fullName,category:out.category,verifyUrl:(process.env.PUBLIC_ORIGIN||'')+'/verify.html?member='+encodeURIComponent(out.membershipNo)})});
app.get('/api/volunteer/me',auth(['VOLUNTEER']),async(req,res)=>{const v=await prisma.volunteer.findUnique({where:{id:req.auth.volunteerId}});res.json({volunteer:publicVolunteer(v)})});
app.get('/api/volunteer/courses',auth(['VOLUNTEER']),async(req,res)=>{const v=await prisma.volunteer.findUnique({where:{id:req.auth.volunteerId},include:{enrollments:{include:{course:true}}}});res.json({courses:v.enrollments.map(e=>({id:e.id,status:e.status,progress:e.progress,course:e.course}))})});
app.get('/api/courses',async(_,res)=>res.json({courses:await prisma.course.findMany({where:{active:true},orderBy:{level:'asc'}})}));
app.post('/api/admin/courses',auth(['ADMIN']),async(req,res)=>{const d=z.object({title:z.string().min(3).max(160),level:z.enum(['C','B','A']),description:z.string().min(3).max(1000)}).parse(req.body);res.status(201).json({course:await prisma.course.create({data:d})})});
app.post('/api/admin/enrollments',auth(['ADMIN']),async(req,res)=>{const d=z.object({volunteerId:z.string(),courseId:z.string()}).parse(req.body);res.status(201).json({enrollment:await prisma.enrollment.create({data:d})})});
app.patch('/api/admin/enrollments/:id',auth(['ADMIN']),async(req,res)=>{const d=z.object({progress:z.coerce.number().int().min(0).max(100),status:z.enum(['ACTIVE','COMPLETED','CANCELLED'])}).parse(req.body);res.json({enrollment:await prisma.enrollment.update({where:{id:req.params.id},data:{...d,completedAt:d.status==='COMPLETED'?new Date():null}})})});
app.listen(PORT,()=>console.log('Fire Shiraz volunteer API listening on '+PORT));
