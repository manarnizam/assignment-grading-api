import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { config } from '../config';

const logError = (err: AppError, req: Request) => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.originalUrl,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    error: {
      name: err.name,
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      stack: err.stack,
      isOperational: err.isOperational
    }
  };

  if (err.statusCode >= 500) {
    console.error('Server Error:', JSON.stringify(logData, null, 2));
  } else if (err.statusCode >= 400) {
    console.warn('Client Error:', JSON.stringify(logData, null, 2));
  }
};

export const errorHandler = (err: AppError, req: Request, res: Response, next: NextFunction): void => {
  logError(err, req);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code;

  if (err.name === 'PrismaClientKnownRequestError') {
    statusCode = 400;
    message = 'Database operation failed';
    code = 'DATABASE_ERROR';
  } else if (err.name === 'PrismaClientValidationError') {
    statusCode = 400;
    message = 'Invalid data provided';
    code = 'VALIDATION_ERROR';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = 'AUTHENTICATION_ERROR';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    code = 'AUTHENTICATION_ERROR';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.message.includes('File too large')) {
      message = 'File size exceeds the maximum limit';
    } else if (err.message.includes('Unexpected field')) {
      message = 'Invalid file field';
    } else {
      message = 'File upload error';
    }
    code = 'FILE_UPLOAD_ERROR';
  }


  if (statusCode >= 500 && config.nodeEnv === 'production') {
    message = 'Internal Server Error';
  }

  const errorResponse: any = {
    error: message,
    code,
    timestamp: new Date().toISOString(),
    path: req.originalUrl
  };

  if (config.nodeEnv === 'development') {
    errorResponse.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
};

export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(`Resource not found - ${req.originalUrl}`, 404, 'NOT_FOUND');
  next(error);
};


export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}; 