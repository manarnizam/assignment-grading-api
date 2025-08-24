import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { StudentService } from '../services/student.service';
import { asyncHandler } from '../middleware/error';

const studentService = new StudentService();

export const getMySubmissions = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const submissions = await studentService.getStudentSubmissions(req.user.id);
  res.json(submissions);
});

export const getMySubmission = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { id } = req.params;
  const submission = await studentService.getStudentSubmission(id, req.user.id);
  res.json(submission);
}); 