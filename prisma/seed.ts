import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const teacherPassword = await bcrypt.hash('teacher123', 10);
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@example.com' },
    update: {},
    create: {
      email: 'teacher@example.com',
      password: teacherPassword,
      name: 'John Teacher',
      role: 'TEACHER',
    },
  });

  const studentPassword = await bcrypt.hash('student123', 10);
  const student = await prisma.user.upsert({
    where: { email: 'student@example.com' },
    update: {},
    create: {
      email: 'student@example.com',
      password: studentPassword,
      name: 'Jane Student',
      role: 'STUDENT',
    },
  });

  const assignment = await prisma.assignment.upsert({
    where: { id: 'assignment-1' },
    update: {},
    create: {
      id: 'assignment-1',
      title: 'Introduction to Programming',
      description: 'Write a simple program that prints "Hello, World!" in your preferred programming language.',
      dueDate: new Date('2024-02-01'),
      teacherId: teacher.id,
    },
  });

  const submission = await prisma.submission.upsert({
    where: { 
      unique_student_assignment: {
        assignmentId: assignment.id,
        studentId: student.id,
      }
    },
    update: {},
    create: {
      assignmentId: assignment.id,
      studentId: student.id,
      text: 'print("Hello, World!")',
    },
  });

  console.log('Seed data created:');
  console.log('Teacher:', teacher.email);
  console.log('Student:', student.email);
  console.log('Assignment:', assignment.title);
  console.log('Submission created:', submission.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 