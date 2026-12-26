import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const courses = [
  ['Web Engineering','WE-101','Frontend, backend and modern web application development.'],
  ['Database Systems','DB-102','Relational databases, SQL, normalization and transactions.'],
  ['Artificial Intelligence','AI-103','Search, reasoning and intelligent systems.'],
  ['Data Structures','DS-104','Core data structures and algorithmic problem solving.'],
  ['Software Engineering','SE-105','Software process, requirements, design and testing.'],
  ['Computer Networks','CN-106','Network models, protocols and communication.'],
  ['Data Warehousing','DW-107','ETL, dimensional modelling and business intelligence.'],
  ['Cyber Security','CY-108','Security principles, threats and defensive practices.'],
  ['Operating Systems','OS-109','Processes, memory, files and concurrency.'],
  ['Machine Learning','ML-110','Supervised and unsupervised learning fundamentals.'],
  ['Cloud Computing','CC-111','Cloud platforms, deployment and scalable services.'],
  ['Human Computer Interaction','HCI-112','Usability, interaction design and evaluation.']
];

try {
  const passwordHash = await bcrypt.hash('QuizNest@123', 12);
  for (const account of [
    { fullName:'QuizNest Admin', email:'admin@quiznest.com', role:'ADMIN' },
    { fullName:'Demo Teacher', email:'teacher@quiznest.com', role:'TEACHER' },
    { fullName:'Demo Student', email:'student@quiznest.com', role:'STUDENT' }
  ]) {
    await prisma.user.upsert({
      where:{email:account.email},
      update:{role:account.role,isActive:true},
      create:{...account,passwordHash}
    });
  }
  const teacher = await prisma.user.findUnique({where:{email:'teacher@quiznest.com'}});
  for (const [title,code,description] of courses) {
    await prisma.course.upsert({
      where:{code},
      update:{title,description,teacherId:teacher.id},
      create:{title,code,description,teacherId:teacher.id}
    });
  }
  console.log(`Seeded demo accounts and ${courses.length} catalogue courses.`);
} finally {
  await prisma.$disconnect();
}
