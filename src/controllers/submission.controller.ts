import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { CreateSubmissionRequest, GradeSubmissionRequest } from '../types';
import { SubmissionService } from '../services/submission.service';
import { asyncHandler } from '../middleware/error';

const submissionService = new SubmissionService();

export const createSubmission = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { assignmentId, text }: CreateSubmissionRequest = req.body;
  const file = req.file;

  const submission = await submissionService.createSubmission(
    req.user.id,
    { assignmentId, text },
    file
  );

  res.status(201).json(submission);
});

export const gradeSubmission = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const { id } = req.params;
  const { grade, feedback }: GradeSubmissionRequest = req.body;

  const updatedSubmission = await submissionService.gradeSubmission(
    id,
    req.user.id,
    { grade, feedback }
  );

  res.json(updatedSubmission);
}); 