import prisma from '../prisma';
import { DatabaseError, NotFoundError } from '../utils/errors';
import { CreateAssignmentRequest } from '../types';
import { AssignmentService } from './assignment.service';

export class TeacherService {
  private assignmentService: AssignmentService;

  constructor() {
    this.assignmentService = new AssignmentService();
  }

  async getAllSubmissions() {
    try {
      const submissions = await prisma.submission.findMany({
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              description: true,
              dueDate: true,
            },
          },
          student: {
            select: {
              id: true,
              name: true,
              email: true,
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
      
      throw new DatabaseError('Failed to retrieve submissions');
    }
  }

  async getSubmission(submissionId: string) {
    try {
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              description: true,
              dueDate: true,
            },
          },
          student: {
            select: {
              id: true,
              name: true,
              email: true,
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

  async createAssignment(teacherId: string, data: CreateAssignmentRequest) {
    return this.assignmentService.createAssignment(teacherId, data);
  }

  async getTeacherAssignments(teacherId: string) {
    return this.assignmentService.getAssignmentsByTeacher(teacherId);
  }
} 