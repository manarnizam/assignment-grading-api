import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CreateAssignmentRequest } from '../types';
import { TeacherService } from '../services/teacher.service';
import { asyncHandler } from '../middleware/error';

const teacherService = new TeacherService();

export const getAllSubmissions = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const submissions = await teacherService.getAllSubmissions();
  res.json(submissions);
});

export const getSubmission = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { id } = req.params;
  const submission = await teacherService.getSubmission(id);
  res.json(submission);
});

export const createAssignment = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { title, description, dueDate }: CreateAssignmentRequest = req.body;
  const assignment = await teacherService.createAssignment(req.user.id, { title, description, dueDate });
  res.status(201).json(assignment);
});

export const getMyAssignments = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const assignments = await teacherService.getTeacherAssignments(req.user.id);
  res.json(assignments);
}); 