import request from 'supertest';
import app from '../app';
import { config } from '../config';
import jwt from 'jsonwebtoken';

describe('Authentication API', () => {
  describe('POST /api/auth/login', () => {
    it('should return 200 and a JWT token for valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: config.adminUsername,
        password: config.adminPassword,
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();

      // Verify token
      const decoded = jwt.verify(res.body.token, config.jwtSecret) as { username: string };
      expect(decoded.username).toBe(config.adminUsername);
    });

    it('should return 401 Unauthorized for invalid password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: config.adminUsername,
        password: 'wrongpassword',
      });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.token).toBeUndefined();
    });

    it('should return 400 Bad Request for missing fields', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: config.adminUsername,
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Route Protection Middleware', () => {
    // We will use a GET request to /api/leads to verify middleware protection
    it('should block request with 401 if no credentials are provided', async () => {
      const res = await request(app).get('/api/leads');
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('required');
    });

    it('should allow request with valid X-API-Key', async () => {
      const res = await request(app).get('/api/leads').set('X-API-Key', config.apiKey);

      // Note: since we mocked or have database calls inside, we might get 200 or database issues depending on mocks,
      // but it should NOT return 401 Unauthorized.
      expect(res.statusCode).not.toBe(401);
    });

    it('should block request with invalid X-API-Key', async () => {
      const res = await request(app).get('/api/leads').set('X-API-Key', 'invalid_key_123');

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should allow request with valid JWT Bearer token', async () => {
      const token = jwt.sign({ username: config.adminUsername, role: 'admin' }, config.jwtSecret);
      const res = await request(app).get('/api/leads').set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).not.toBe(401);
    });

    it('should block request with invalid JWT Bearer token', async () => {
      const res = await request(app)
        .get('/api/leads')
        .set('Authorization', 'Bearer invalidtoken123');

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
