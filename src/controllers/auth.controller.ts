import { Request, Response } from 'express';
import { LoginRequest } from '../types';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../middleware/error';

const authService = new AuthService();

export const login = asyncHandler(async (req: Request<{}, {}, LoginRequest>, res: Response): Promise<void> => {
  const result = await authService.login(req.body);
  res.json(result);
}); 