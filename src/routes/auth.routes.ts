import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

const router = Router();

// Endpoint for JWT token generation
router.post('/login', AuthController.login);

export default router;
