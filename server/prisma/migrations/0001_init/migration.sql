-- Initial schema for the Shiraz Fire Department volunteer portal
CREATE TYPE "Role" AS ENUM ('ADMIN','VOLUNTEER');
CREATE TYPE "VolunteerStatus" AS ENUM ('PENDING','APPROVED','REJECTED','SUSPENDED');
CREATE TYPE "Category" AS ENUM ('VOLUNTEER','YOUTH');
CREATE TYPE "CourseLevel" AS ENUM ('C','B','A');
CREATE TYPE "EnrollmentStatus" AS ENUM ('ACTIVE','COMPLETED','CANCELLED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'VOLUNTEER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Volunteer" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "nationalIdHash" TEXT NOT NULL,
  "nationalIdCipher" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "age" INTEGER NOT NULL,
  "phone" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "category" "Category" NOT NULL,
  "status" "VolunteerStatus" NOT NULL DEFAULT 'PENDING',
  "membershipNo" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Volunteer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Course" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "level" "CourseLevel" NOT NULL,
  "description" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Enrollment" (
  "id" TEXT NOT NULL,
  "volunteerId" TEXT NOT NULL,
  "courseId" TEXT NOT NULL,
  "status" "EnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "progress" INTEGER NOT NULL DEFAULT 0,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "Enrollment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE UNIQUE INDEX "Volunteer_userId_key" ON "Volunteer"("userId");
CREATE UNIQUE INDEX "Volunteer_nationalIdHash_key" ON "Volunteer"("nationalIdHash");
CREATE UNIQUE INDEX "Volunteer_membershipNo_key" ON "Volunteer"("membershipNo");
CREATE UNIQUE INDEX "Enrollment_volunteerId_courseId_key" ON "Enrollment"("volunteerId","courseId");
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Volunteer" ADD CONSTRAINT "Volunteer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_volunteerId_fkey" FOREIGN KEY ("volunteerId") REFERENCES "Volunteer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
