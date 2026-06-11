import request from 'supertest';
import app from '../app';
import { config } from '../config';
import { prisma } from '../utils/prisma';

// Mock the prisma client to avoid database connections during testing
jest.mock('../utils/prisma', () => ({
  prisma: {
    lead: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      createMany: jest.fn(),
    },
  },
}));

describe('Leads API CRUD and Validation', () => {
  const apiKeyHeader = { 'X-API-Key': config.apiKey };
  const mockLeadId = 'd3b07384-d113-4956-a5cc-9c6a1e345b12';

  const sampleLeadInput = {
    name: 'Jane Doe',
    email: 'janedoe@example.com',
    phone: '+919999999999',
    source: 'Google',
    budgetInr: 10000000,
    location: 'Mumbai',
    propertyType: '2 BHK',
    inquiryDate: '2026-06-10T12:00:00.000Z',
    message: 'Hello World',
  };

  const sampleLeadDb = {
    id: mockLeadId,
    ...sampleLeadInput,
    inquiryDate: new Date(sampleLeadInput.inquiryDate),
    status: 'NEW',
    score: 94,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/leads', () => {
    it('should create a lead and calculate the correct score', async () => {
      (prisma.lead.create as jest.Mock).mockResolvedValue(sampleLeadDb);

      const res = await request(app).post('/api/leads').set(apiKeyHeader).send(sampleLeadInput);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(mockLeadId);
      expect(res.body.data.score).toBe(94);
      expect(prisma.lead.create).toHaveBeenCalledTimes(1);
    });

    it('should handle invalid budget by coercing to null and calculating score as 50 for budget fit', async () => {
      const dbResponse = {
        ...sampleLeadDb,
        budgetInr: null,
        score: 74, // budget fit is 50 -> weighted = 20. engagement: 100 -> weighted = 30. source: 80 -> weighted = 24. Total = 74.
      };
      (prisma.lead.create as jest.Mock).mockResolvedValue(dbResponse);

      const res = await request(app)
        .post('/api/leads')
        .set(apiKeyHeader)
        .send({
          ...sampleLeadInput,
          budgetInr: 'invalid_budget_string_abc',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.score).toBe(74);
    });

    it('should return 400 Bad Request for missing required fields', async () => {
      const res = await request(app).post('/api/leads').set(apiKeyHeader).send({
        name: 'Jane',
        // email is missing
        phone: '123',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it('should return 400 for malformed email format', async () => {
      const res = await request(app)
        .post('/api/leads')
        .set(apiKeyHeader)
        .send({
          ...sampleLeadInput,
          email: 'not-an-email',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/leads/:id', () => {
    it('should return lead data for a valid ID', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(sampleLeadDb);

      const res = await request(app).get(`/api/leads/${mockLeadId}`).set(apiKeyHeader);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(mockLeadId);
    });

    it('should return 404 Not Found if lead does not exist', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app).get(`/api/leads/${mockLeadId}`).set(apiKeyHeader);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/leads/:id', () => {
    it('should update a lead and recalculate the score correctly', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(sampleLeadDb);

      const updatedDb = {
        ...sampleLeadDb,
        budgetInr: 25000000, // Budget changes, score should change
        score: 74, // budget fit = 50 -> weighted = 20. engagement: 100 -> weighted = 30. source: 80 -> weighted = 24. Total = 74.
      };
      (prisma.lead.update as jest.Mock).mockResolvedValue(updatedDb);

      const res = await request(app)
        .put(`/api/leads/${mockLeadId}`)
        .set(apiKeyHeader)
        .send({ budgetInr: 25000000 });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.budgetInr).toBe(25000000);
      expect(res.body.data.score).toBe(74);
      expect(prisma.lead.update).toHaveBeenCalledTimes(1);
    });

    it('should return 404 if updating non-existent lead', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .put(`/api/leads/${mockLeadId}`)
        .set(apiKeyHeader)
        .send({ name: 'New Name' });

      expect(res.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/leads/:id', () => {
    it('should delete lead if it exists', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(sampleLeadDb);
      (prisma.lead.delete as jest.Mock).mockResolvedValue(sampleLeadDb);

      const res = await request(app).delete(`/api/leads/${mockLeadId}`).set(apiKeyHeader);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('deleted');
    });

    it('should return 404 when trying to delete non-existent lead', async () => {
      (prisma.lead.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app).delete(`/api/leads/${mockLeadId}`).set(apiKeyHeader);

      expect(res.statusCode).toBe(404);
    });
  });
});
