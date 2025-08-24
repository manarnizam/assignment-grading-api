import prisma from '../prisma';
import { 
  NotFoundError, 
  ConflictError, 
  BusinessLogicError,
  DatabaseError 
} from '../utils/errors';
import { CreateAssignmentRequest } from '../types';

export class AssignmentService {
  async createAssignment(teacherId: string, data: CreateAssignmentRequest) {
    try {
      if (data.dueDate) {
        const dueDate = new Date(data.dueDate);
        const now = new Date();
        
        if (dueDate <= now) {
          throw new BusinessLogicError('Due date must be in the future');
        }
        
        const oneYearFromNow = new Date();
        oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
        
        if (dueDate > oneYearFromNow) {
          console.warn(`Assignment "${data.title}" has a due date more than 1 year in the future`);
        }
      }

      const assignment = await prisma.assignment.create({
        data: {
          title: data.title.trim(),
          description: data.description?.trim(),
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          teacherId,
        },
        include: {
          teacher: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              submissions: true,
            },
          },
        },
      });

      return assignment;
    } catch (error: any) {
      if (error instanceof BusinessLogicError) {
        throw error;
      }
      
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to create assignment');
    }
  }

  async getAssignmentsByTeacher(teacherId: string) {
    try {
      const assignments = await prisma.assignment.findMany({
        where: {
          teacherId,
        },
        include: {
          _count: {
            select: {
              submissions: true,
            },
          },
        },
        orderBy: [
          { dueDate: 'asc' },
          { createdAt: 'desc' },
        ],
      });

      return assignments;
    } catch (error: any) {
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve assignments');
    }
  }

  async getAssignmentById(id: string, includeInactive = false) {
    try {
      const assignment = await prisma.assignment.findFirst({
        where: {
          id,
        },
        include: {
          teacher: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              submissions: true,
            },
          },
        },
      });

      if (!assignment) {
        throw new NotFoundError('Assignment');
      }

      return assignment;
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Failed to retrieve assignment');
    }
  }


} 