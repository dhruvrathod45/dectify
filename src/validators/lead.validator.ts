import { z } from 'zod';

export const createLeadSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name cannot be empty'),
  email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
  phone: z.string({ required_error: 'Phone is required' }).trim().min(1, 'Phone cannot be empty'),
  source: z
    .string({ required_error: 'Source is required' })
    .trim()
    .min(1, 'Source cannot be empty'),
  budgetInr: z.preprocess((val) => {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') return val;
    const cleanVal = String(val).replace(/[^0-9.-]/g, '');
    const num = Number(cleanVal);
    return isNaN(num) ? null : num;
  }, z.number().nullable().optional()),
  location: z
    .string({ required_error: 'Location is required' })
    .trim()
    .min(1, 'Location cannot be empty'),
  propertyType: z
    .string({ required_error: 'Property type is required' })
    .trim()
    .min(1, 'Property type cannot be empty'),
  inquiryDate: z.preprocess(
    (val) => {
      if (!val) return undefined;
      const date = new Date(val as string | number | Date);
      return isNaN(date.getTime()) ? undefined : date;
    },
    z.date({ required_error: 'Inquiry date is required and must be a valid date' }),
  ),
  message: z.string().trim().nullable().optional(),
  status: z.string().trim().default('NEW'),
});

export const updateLeadSchema = createLeadSchema.partial();

export const queryLeadsSchema = z.object({
  source: z.string().optional(),
  minScore: z.preprocess(
    (val) => (val ? Number(val) : undefined),
    z.number().min(0).max(100).optional(),
  ),
  maxScore: z.preprocess(
    (val) => (val ? Number(val) : undefined),
    z.number().min(0).max(100).optional(),
  ),
  startDate: z.preprocess(
    (val) => (val ? new Date(val as string) : undefined),
    z.date().optional(),
  ),
  endDate: z.preprocess((val) => (val ? new Date(val as string) : undefined), z.date().optional()),
  sortBy: z.enum(['score', 'createdAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.preprocess((val) => (val ? Math.max(1, Number(val)) : 1), z.number().default(1)),
  pageSize: z.preprocess((val) => (val ? Math.max(1, Number(val)) : 10), z.number().default(10)),
});
