import prisma from '../prisma';
import { DatabaseError, NotFoundError } from '../utils/errors';

export class StudentService {
  async getStudentSubmissions(studentId: string) {
    try {
      const submissions = await prisma.submission.findMany({
        where: {
          studentId,
        },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              description: true,
              dueDate: true,
            },
          },
          gradedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          submittedAt: 'desc',
        },
      });

      return submissions;
    } catch (error: any) {
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve student submissions');
    }
  }

  async getStudentSubmission(submissionId: string, studentId: string) {
    try {
      const submission = await prisma.submission.findFirst({
        where: {
          id: submissionId,
          studentId,
        },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              description: true,
              dueDate: true,
            },
          },
          gradedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      if (!submission) {
        throw new NotFoundError('Submission');
      }

      return submission;
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve submission');
    }
  }
} 