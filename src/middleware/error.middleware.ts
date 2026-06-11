import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { config } from '../config';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void => {
  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
    return;
  }

  // Handle Custom Application Errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // Handle Database Errors (e.g. Prisma unique constraints, connection issues)
  // Check if error is related to Prisma (e.g. has code P2002)
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaErr = err as { code?: string; meta?: { target?: string[] } };
    if (prismaErr.code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'Conflict: A record with this unique constraint already exists.',
        errors: prismaErr.meta?.target || [],
      });
      return;
    }
  }

  // Fallback for all other unexpected errors
  const isProduction = config.nodeEnv === 'production';

  if (config.nodeEnv !== 'test') {
    console.error('💥 Unhandled system error:', err);
  }

  res.status(500).json({
    success: false,
    message: isProduction ? 'Internal Server Error' : err.message,
    ...(!isProduction ? { stack: err.stack } : {}),
  });
};
