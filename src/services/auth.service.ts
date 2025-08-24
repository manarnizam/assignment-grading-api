import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import prisma from '../prisma';
import { config } from '../config';
import { LoginRequest } from '../types';
import { DatabaseError, AuthenticationError } from '../utils/errors';

export class AuthService {
  async login(credentials: LoginRequest) {
    try {
      const { email, password } = credentials;

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new AuthenticationError('Invalid credentials');
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        throw new AuthenticationError('Invalid credentials');
      }

      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn } as SignOptions
      );

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      };
    } catch (error: any) {
      if (error instanceof AuthenticationError) {
        throw error;
      }
      
      if (error.code === 'P1001' || error.code === 'P1008' || error.message?.includes('connect')) {
        throw new DatabaseError('Database is currently unavailable. Please try again later.');
      }
      
      throw new DatabaseError('Authentication failed');
    }
  }
} 