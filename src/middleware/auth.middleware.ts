import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UnauthorizedError } from '../utils/errors';

export interface AuthenticatedRequest extends Request {
  user?: {
    username: string;
    role: string;
  };
  apiKeyVerified?: boolean;
}

/**
 * Middleware validating X-API-Key header.
 */
export const apiKeyAuth = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = req.header('X-API-Key');
  if (!apiKey || apiKey !== config.apiKey) {
    throw new UnauthorizedError('Unauthorized: Invalid or missing API Key');
  }
  (req as AuthenticatedRequest).apiKeyVerified = true;
  next();
};

/**
 * Middleware validating JWT Bearer token in the Authorization header.
 */
export const jwtAuth = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Unauthorized: Missing or invalid Authorization header');
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as { username: string; role: string };
    (req as AuthenticatedRequest).user = decoded;
    next();
  } catch (err) {
    throw new UnauthorizedError('Unauthorized: Invalid or expired JWT token');
  }
};

/**
 * Unified auth middleware allowing access if EITHER a valid API Key or valid JWT is provided.
 */
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = req.header('X-API-Key');
  const authHeader = req.header('Authorization');

  // Try API key auth
  if (apiKey) {
    if (apiKey === config.apiKey) {
      (req as AuthenticatedRequest).apiKeyVerified = true;
      return next();
    } else {
      throw new UnauthorizedError('Unauthorized: Invalid API Key');
    }
  }

  // Try JWT auth
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as { username: string; role: string };
      (req as AuthenticatedRequest).user = decoded;
      return next();
    } catch (err) {
      throw new UnauthorizedError('Unauthorized: Invalid or expired JWT token');
    }
  }

  // Neither provided
  throw new UnauthorizedError(
    'Unauthorized: API Key (X-API-Key) or Bearer Token (Authorization) required',
  );
};
