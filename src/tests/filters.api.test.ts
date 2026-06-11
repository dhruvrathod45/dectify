import request from 'supertest';
import app from '../app';
import { config } from '../config';
import { prisma } from '../utils/prisma';

// Mock the prisma client to isolate db layer
jest.mock('../utils/prisma', () => ({
  prisma: {
    lead: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

describe('Leads API Filtering, Sorting, and Pagination', () => {
  const apiKeyHeader = { 'X-API-Key': config.apiKey };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should query leads with correct filter parameters, sorting, and offset calculations', async () => {
    const mockLeads = [
      { id: '1', name: 'Lead 1', score: 85, createdAt: new Date() },
      { id: '2', name: 'Lead 2', score: 90, createdAt: new Date() },
    ];

    (prisma.lead.findMany as jest.Mock).mockResolvedValue(mockLeads);
    (prisma.lead.count as jest.Mock).mockResolvedValue(2);

    const res = await request(app).get('/api/leads').set(apiKeyHeader).query({
      source: 'Google',
      minScore: 80,
      maxScore: 95,
      startDate: '2026-06-01',
      endDate: '2026-06-12',
      sortBy: 'score',
      order: 'desc',
      page: 2,
      pageSize: 5,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({
      page: 2,
      pageSize: 5,
      totalRecords: 2,
      totalPages: 1,
    });

    // Verify Prisma query generation details
    expect(prisma.lead.findMany).toHaveBeenCalledWith({
      where: {
        source: { equals: 'Google', mode: 'insensitive' },
        score: { gte: 80, lte: 95 },
        inquiryDate: { gte: new Date('2026-06-01'), lte: new Date('2026-06-12') },
      },
      orderBy: { score: 'desc' },
      skip: 5, // page 2 with size 5 skips 5 records
      take: 5,
    });
  });

  it('should fallback to defaults when query parameters are omitted', async () => {
    (prisma.lead.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.lead.count as jest.Mock).mockResolvedValue(0);

    const res = await request(app).get('/api/leads').set(apiKeyHeader);

    expect(res.statusCode).toBe(200);
    expect(prisma.lead.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 10,
    });
  });
});
