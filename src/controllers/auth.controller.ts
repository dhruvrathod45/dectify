import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { loginSchema } from '../validators/auth.validator';
import { UnauthorizedError } from '../utils/errors';

export class AuthController {
  /**
   * Validates admin login credentials and returns a JWT token.
   */
  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, password } = loginSchema.parse(req.body);

      if (username !== config.adminUsername || password !== config.adminPassword) {
        throw new UnauthorizedError('Invalid credentials: bad username or password');
      }

      const token = jwt.sign({ username, role: 'admin' }, config.jwtSecret, { expiresIn: '24h' });

      res.status(200).json({
        success: true,
        message: 'Authentication successful',
        token,
      });
    } catch (error) {
      next(error);
    }
  }
}
