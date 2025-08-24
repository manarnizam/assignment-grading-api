import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateSubmissionRequest {
  assignmentId: string;
  text?: string;
}

export interface GradeSubmissionRequest {
  grade: number;
  feedback?: string;
}

export interface CreateAssignmentRequest {
  title: string;
  description?: string;
  dueDate?: string;
}

export interface NotificationJob {
  submissionId: string;
  studentEmail: string;
  assignmentTitle: string;
  grade: number;
  feedback?: string;
} 