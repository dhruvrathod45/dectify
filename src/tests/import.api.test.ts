import request from 'supertest';
import app from '../app';
import { config } from '../config';
import { prisma } from '../utils/prisma';

// Mock the prisma client
jest.mock('../utils/prisma', () => ({
  prisma: {
    lead: {
      createMany: jest.fn(),
    },
  },
}));

describe('Leads API CSV Bulk Import', () => {
  const apiKeyHeader = { 'X-API-Key': config.apiKey };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should parse, validate and import valid rows while reporting failures for invalid rows', async () => {
    (prisma.lead.createMany as jest.Mock).mockResolvedValue({ count: 1 });

    // Construct a test CSV buffer with 1 valid row and 1 invalid row
    const csvContent =
      'Name,email,phone,source,Budget INR,location,propertyType,inquiryDate,message,status\n' +
      'John Doe,johndoe@example.com,+919876543210,Referral,15000000,Mumbai,2 BHK,2026-06-11T12:00:00.000Z,,NEW\n' + // Valid
      ',invalid-email,9999999,Walk-in,abc,Delhi,3 BHK,not-a-date,,NEW'; // Invalid: name missing, bad email, bad date, budget abc (coerced but other fields fail)

    const csvBuffer = Buffer.from(csvContent, 'utf-8');

    const res = await request(app)
      .post('/api/leads/import')
      .set(apiKeyHeader)
      .attach('file', csvBuffer, 'leads.csv');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.successCount).toBe(1);
    expect(res.body.failureCount).toBe(1);
    expect(res.body.failures).toHaveLength(1);

    // Assert detailed failure details
    expect(res.body.failures[0]).toEqual({
      row: 2,
      email: 'invalid-email',
      message: expect.stringContaining('Name cannot be empty'),
    });

    // Check that createMany was invoked with the single valid lead
    expect(prisma.lead.createMany).toHaveBeenCalledTimes(1);
    const createManyPayload = (prisma.lead.createMany as jest.Mock).mock.calls[0][0];
    expect(createManyPayload.data).toHaveLength(1);
    expect(createManyPayload.data[0].name).toBe('John Doe');
    expect(createManyPayload.data[0].email).toBe('johndoe@example.com');
    expect(createManyPayload.data[0].score).toBe(94); // budget 15M (100 -> 40), recency 0 days (80 -> 24), referral source (100 -> 30) = 94
  });

  it('should return 400 Bad Request if no file is uploaded', async () => {
    const res = await request(app).post('/api/leads/import').set(apiKeyHeader);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('No file uploaded');
  });
});
