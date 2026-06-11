import { prisma } from '../utils/prisma';
import { Prisma, Lead } from '@prisma/client';

export interface LeadFilters {
  source?: string;
  minScore?: number;
  maxScore?: number;
  startDate?: Date;
  endDate?: Date;
}

export interface LeadSort {
  sortBy?: 'score' | 'createdAt';
  order?: 'asc' | 'desc';
}

export interface LeadPagination {
  page: number;
  pageSize: number;
}

export class LeadRepository {
  /**
   * Creates a new lead.
   */
  public async create(data: Prisma.LeadCreateInput): Promise<Lead> {
    return prisma.lead.create({ data });
  }

  /**
   * Finds a lead by its ID.
   */
  public async findById(id: string): Promise<Lead | null> {
    return prisma.lead.findUnique({ where: { id } });
  }

  /**
   * Updates an existing lead.
   */
  public async update(id: string, data: Prisma.LeadUpdateInput): Promise<Lead> {
    return prisma.lead.update({
      where: { id },
      data,
    });
  }

  /**
   * Deletes a lead.
   */
  public async delete(id: string): Promise<Lead> {
    return prisma.lead.delete({ where: { id } });
  }

  /**
   * Finds leads based on filtering, sorting, and pagination options,
   * returning both matching records and total count.
   */
  public async findManyAndCount(
    filters: LeadFilters,
    sort: LeadSort,
    pagination: LeadPagination,
  ): Promise<{ data: Lead[]; totalRecords: number }> {
    const where: Prisma.LeadWhereInput = {};

    // Filter by Source (Case-insensitive match)
    if (filters.source) {
      where.source = {
        equals: filters.source,
        mode: 'insensitive',
      };
    }

    // Filter by Lead Score range
    if (filters.minScore !== undefined || filters.maxScore !== undefined) {
      where.score = {};
      if (filters.minScore !== undefined) {
        where.score.gte = filters.minScore;
      }
      if (filters.maxScore !== undefined) {
        where.score.lte = filters.maxScore;
      }
    }

    // Filter by Inquiry Date range
    if (filters.startDate !== undefined || filters.endDate !== undefined) {
      where.inquiryDate = {};
      if (filters.startDate !== undefined) {
        where.inquiryDate.gte = filters.startDate;
      }
      if (filters.endDate !== undefined) {
        where.inquiryDate.lte = filters.endDate;
      }
    }

    const orderBy: Prisma.LeadOrderByWithRelationInput = {};
    const sortBy = sort.sortBy || 'createdAt';
    const order = sort.order || 'desc';
    orderBy[sortBy] = order;

    const skip = (pagination.page - 1) * pagination.pageSize;
    const take = pagination.pageSize;

    const [data, totalRecords] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy,
        skip,
        take,
      }),
      prisma.lead.count({ where }),
    ]);

    return { data, totalRecords };
  }

  /**
   * Bulk inserts multiple leads.
   */
  public async createMany(leads: Prisma.LeadCreateManyInput[]): Promise<Prisma.BatchPayload> {
    return prisma.lead.createMany({ data: leads });
  }
}
