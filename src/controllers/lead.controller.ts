import { Request, Response, NextFunction } from 'express';
import { LeadService } from '../services/lead.service';
import { createLeadSchema, updateLeadSchema, queryLeadsSchema } from '../validators/lead.validator';
import { BadRequestError } from '../utils/errors';

export class LeadController {
  private leadService: LeadService;

  constructor() {
    this.leadService = new LeadService();
  }

  /**
   * Handles POST /api/leads
   */
  public createLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createLeadSchema.parse(req.body);
      const lead = await this.leadService.createLead(validatedData);

      res.status(201).json({
        success: true,
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles GET /api/leads/:id
   */
  public getLeadById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const lead = await this.leadService.getLeadById(id);

      res.status(200).json({
        success: true,
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles PUT /api/leads/:id
   */
  public updateLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const validatedData = updateLeadSchema.parse(req.body);
      const lead = await this.leadService.updateLead(id, validatedData);

      res.status(200).json({
        success: true,
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles DELETE /api/leads/:id
   */
  public deleteLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const lead = await this.leadService.deleteLead(id);

      res.status(200).json({
        success: true,
        message: 'Lead deleted successfully',
        data: { id: lead.id },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles GET /api/leads (queries with filtering, sorting, and pagination)
   */
  public getLeads = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { source, minScore, maxScore, startDate, endDate, sortBy, order, page, pageSize } =
        queryLeadsSchema.parse(req.query);

      const filters = { source, minScore, maxScore, startDate, endDate };
      const sort = { sortBy, order };
      const pagination = { page, pageSize };

      const result = await this.leadService.getLeads(filters, sort, pagination);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles POST /api/leads/import
   */
  public importLeads = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.file) {
        throw new BadRequestError(
          'No file uploaded. Please upload a CSV file with field name "file"',
        );
      }

      const report = await this.leadService.importLeadsFromCsv(req.file.buffer);

      res.status(200).json({
        success: true,
        ...report,
      });
    } catch (error) {
      next(error);
    }
  };
}
