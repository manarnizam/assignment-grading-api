import prisma from '../prisma';
import { 
  NotFoundError, 
  ConflictError, 
  BusinessLogicError,
  DatabaseError 
} from '../utils/errors';
import { CreateSubmissionRequest, GradeSubmissionRequest } from '../types';
import { AssignmentService } from './assignment.service';
import { addNotificationJob } from '../queue';
import fs from 'fs/promises';

export class SubmissionService {
  private assignmentService = new AssignmentService();

  async createSubmission(
    studentId: string, 
    data: CreateSubmissionRequest, 
    file?: Express.Multer.File
  ) {
    try {
      const assignment = await this.assignmentService.getAssignmentById(data.assignmentId);
      
      if (assignment.dueDate && new Date() > assignment.dueDate) {
        throw new BusinessLogicError('Assignment deadline has passed');
      }

      const existingSubmission = await prisma.submission.findUnique({
        where: {
          unique_student_assignment: {
            assignmentId: data.assignmentId,
            studentId,
          },
        },
      });

      if (existingSubmission) {
        throw new ConflictError('You have already submitted this assignment');
      }

      if (!data.text && !file) {
        throw new BusinessLogicError('Either text content or file upload is required');
      }

      const isLate = assignment.dueDate ? new Date() > assignment.dueDate : false;

        const submissionData: any = {
          assignmentId: data.assignmentId,
          studentId,
          text: data.text?.trim(),
        };

        if (file) {
          submissionData.filePath = file.path;
        }

      const submission = await prisma.submission.create({
        data: submissionData,
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              dueDate: true,
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      if (isLate) {
        console.warn(`Late submission: Student ${submission.student.name} submitted assignment "${submission.assignment.title}" after deadline`);
      }

      return submission;
    } catch (error: any) {
      if (file?.path) {
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to clean up uploaded file:', unlinkError);
        }
      }

      if (error instanceof BusinessLogicError || error instanceof ConflictError) {
        throw error;
      }
      
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to create submission');
    }
  }

  async getSubmissionsByStudent(studentId: string) {
    try {
      const submissions = await prisma.submission.findMany({
        where: { studentId },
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
        orderBy: { submittedAt: 'desc' },
      });

      return submissions;
    } catch (error: any) {
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve submissions');
    }
  }

  async getAllSubmissions(filters?: {
    assignmentId?: string;
    reviewed?: boolean;
  }) {
    try {
      const submissions = await prisma.submission.findMany({
        where: {
          ...(filters?.assignmentId && { assignmentId: filters.assignmentId }),
          ...(filters?.reviewed !== undefined && { reviewed: filters.reviewed }),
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
        orderBy: [
          { reviewed: 'asc' },
          { submittedAt: 'desc' },
        ],
      });

      return submissions;
    } catch (error: any) {
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve submissions');
    }
  }

  async getSubmissionById(id: string, includeFileContent = false) {
    try {
      const submission = await prisma.submission.findUnique({
        where: { id },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              description: true,
              dueDate: true,
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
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
      throw new DatabaseError('Failed to retrieve submission');
    }
  }

  async gradeSubmission(
    submissionId: string, 
    teacherId: string, 
    gradeData: GradeSubmissionRequest
  ) {
    try {
      const submission = await this.getSubmissionById(submissionId);

      if (submission.assignment.teacher.id !== teacherId) {
        throw new BusinessLogicError('You can only grade submissions for your own assignments');
      }

      if (submission.reviewed) {
        console.warn(`Re-grading submission ${submissionId} by teacher ${teacherId}`);
      }

      if (gradeData.grade < 0 || gradeData.grade > 100) {
        throw new BusinessLogicError('Grade must be between 0 and 100');
      }

      const updatedSubmission = await prisma.submission.update({
        where: { id: submissionId },
        data: {
          grade: gradeData.grade,
          feedback: gradeData.feedback?.trim(),
          reviewed: true,
          reviewedAt: new Date(),
          gradedById: teacherId,
        },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          assignment: {
            select: {
              id: true,
              title: true,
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

      try {
        await addNotificationJob({
          submissionId: submission.id,
          studentEmail: updatedSubmission.student.email,
          assignmentTitle: updatedSubmission.assignment.title,
          grade: gradeData.grade,
          feedback: gradeData.feedback,
        });
      } catch (queueError) {
        console.error('Failed to queue notification:', queueError);
      }

      return updatedSubmission;
    } catch (error: any) {
      if (error instanceof BusinessLogicError || error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError('Failed to grade submission');
    }
  }


} 