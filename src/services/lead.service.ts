import {
  LeadRepository,
  LeadFilters,
  LeadSort,
  LeadPagination,
} from '../repositories/lead.repository';
import { LeadScoringService } from './scoring.service';
import { createLeadSchema, updateLeadSchema } from '../validators/lead.validator';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { parseCsv } from '../utils/csv';
import { Lead, Prisma } from '@prisma/client';

export class LeadService {
  private leadRepository: LeadRepository;

  constructor() {
    this.leadRepository = new LeadRepository();
  }

  /**
   * Creates a new lead and calculates its score.
   */
  public async createLead(data: z.infer<typeof createLeadSchema>): Promise<Lead> {
    const score = LeadScoringService.calculateScore(
      data.budgetInr,
      data.inquiryDate,
      data.message,
      data.source,
    );

    const leadInput: Prisma.LeadCreateInput = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      source: data.source,
      budgetInr: data.budgetInr,
      location: data.location,
      propertyType: data.propertyType,
      inquiryDate: data.inquiryDate,
      message: data.message,
      status: data.status || 'NEW',
      score,
    };

    return this.leadRepository.create(leadInput);
  }

  /**
   * Retrieves a lead by ID. Throws NotFoundError if not found.
   */
  public async getLeadById(id: string): Promise<Lead> {
    const lead = await this.leadRepository.findById(id);
    if (!lead) {
      throw new NotFoundError(`Lead with ID ${id} not found`);
    }
    return lead;
  }

  /**
   * Updates an existing lead, merging payload with current fields to recalculate its score.
   */
  public async updateLead(id: string, data: z.infer<typeof updateLeadSchema>): Promise<Lead> {
    const existingLead = await this.getLeadById(id);

    // Merge existing and new properties for correct scoring recalculation
    const mergedBudget = data.budgetInr !== undefined ? data.budgetInr : existingLead.budgetInr;
    const mergedInquiryDate =
      data.inquiryDate !== undefined ? data.inquiryDate : existingLead.inquiryDate;
    const mergedMessage = data.message !== undefined ? data.message : existingLead.message;
    const mergedSource = data.source !== undefined ? data.source : existingLead.source;

    const newScore = LeadScoringService.calculateScore(
      mergedBudget,
      mergedInquiryDate,
      mergedMessage,
      mergedSource,
    );

    const leadUpdate: Prisma.LeadUpdateInput = {
      ...data,
      score: newScore,
    };

    return this.leadRepository.update(id, leadUpdate);
  }

  /**
   * Deletes a lead. Throws NotFoundError if not found.
   */
  public async deleteLead(id: string): Promise<Lead> {
    await this.getLeadById(id);
    return this.leadRepository.delete(id);
  }

  /**
   * Retrieves paginated, sorted, and filtered leads.
   */
  public async getLeads(filters: LeadFilters, sort: LeadSort, pagination: LeadPagination) {
    const { data, totalRecords } = await this.leadRepository.findManyAndCount(
      filters,
      sort,
      pagination,
    );

    const totalPages = Math.ceil(totalRecords / pagination.pageSize);

    return {
      data,
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalRecords,
        totalPages,
      },
    };
  }

  /**
   * Bulk imports leads from a CSV buffer, parsing rows and skipping invalid ones.
   */
  public async importLeadsFromCsv(buffer: Buffer) {
    let rawRecords: Record<string, string>[];
    try {
      rawRecords = await parseCsv(buffer);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      throw new BadRequestError(`Failed to parse CSV file: ${errorMessage}`);
    }

    const validLeads: Prisma.LeadCreateManyInput[] = [];
    const failures: { row: number; email: string; message: string }[] = [];

    const normalizeKey = (key: string): string => {
      return key.toLowerCase().replace(/[^a-z0-9]/g, '');
    };

    const getRowValue = (
      row: Record<string, string>,
      possibleKeys: string[],
    ): string | undefined => {
      for (const key of Object.keys(row)) {
        const normKey = normalizeKey(key);
        if (possibleKeys.includes(normKey)) {
          return row[key];
        }
      }
      return undefined;
    };

    for (let i = 0; i < rawRecords.length; i++) {
      const row = rawRecords[i];
      const rowNum = i + 1;

      // Extract values with flexible headers support
      const name = getRowValue(row, ['name', 'fullname', 'leadname']);
      const email = getRowValue(row, ['email', 'emailaddress', 'mail']);
      const phone = getRowValue(row, ['phone', 'phonenumber', 'mobile', 'tel']);
      const source = getRowValue(row, ['source', 'leadsource']);
      const budgetInrRaw = getRowValue(row, ['budgetinr', 'budget', 'budget_inr', 'price']);
      const location = getRowValue(row, ['location', 'city', 'address']);
      const propertyType = getRowValue(row, ['propertytype', 'property_type', 'type']);
      const inquiryDateRaw = getRowValue(row, ['inquirydate', 'inquiry_date', 'date']);
      const message = getRowValue(row, ['message', 'notes', 'inquirymessage', 'desc']);
      const status = getRowValue(row, ['status', 'leadstatus']) || 'NEW';

      // Parse and normalize types for validation schema
      const mappedRow = {
        name: name !== undefined ? name : '',
        email: email !== undefined ? email : '',
        phone: phone !== undefined ? phone : '',
        source: source !== undefined ? source : '',
        budgetInr: budgetInrRaw, // schema preprocesses string -> number/null
        location: location !== undefined ? location : '',
        propertyType: propertyType !== undefined ? propertyType : '',
        inquiryDate: inquiryDateRaw, // schema preprocesses string -> Date
        message: message !== undefined ? message : null,
        status,
      };

      const result = createLeadSchema.safeParse(mappedRow);

      if (!result.success) {
        // Collect errors per validation issue
        const errMsgs = result.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', ');
        failures.push({
          row: rowNum,
          email: email || 'unknown',
          message: errMsgs,
        });
        continue;
      }

      // Safe parse succeeded, calculate score and push to import list
      const validatedData = result.data;
      const score = LeadScoringService.calculateScore(
        validatedData.budgetInr,
        validatedData.inquiryDate,
        validatedData.message,
        validatedData.source,
      );

      validLeads.push({
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
        source: validatedData.source,
        budgetInr: validatedData.budgetInr,
        location: validatedData.location,
        propertyType: validatedData.propertyType,
        inquiryDate: validatedData.inquiryDate,
        message: validatedData.message,
        status: validatedData.status,
        score,
      });
    }

    // Insert all validated leads inside a Prisma transaction block
    if (validLeads.length > 0) {
      await this.leadRepository.createMany(validLeads);
    }

    return {
      successCount: validLeads.length,
      failureCount: failures.length,
      failures,
    };
  }
}

// Add import of z for type definitions inside service
import { z } from 'zod';
