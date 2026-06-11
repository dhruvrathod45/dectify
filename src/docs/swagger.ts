import swaggerJsdoc from 'swagger-jsdoc';
import { config } from '../config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'DECTIFY Lead Management & Scoring API',
      version: '1.0.0',
      description:
        'Production-ready REST API for Lead Management, scoring, sorting, filtering, and CSV bulk import.',
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Local development server',
      },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API key authentication. Include it in the header: X-API-Key',
        },
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT in the format: Bearer <token>',
        },
      },
      schemas: {
        Lead: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: 'd3b07384-d113-4956-a5cc-9c6a1e345b12' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'johndoe@example.com' },
            phone: { type: 'string', example: '+919876543210' },
            source: { type: 'string', example: 'Google' },
            budgetInr: { type: 'number', nullable: true, example: 7500000 },
            location: { type: 'string', example: 'Mumbai' },
            propertyType: { type: 'string', example: '3 BHK Apartment' },
            inquiryDate: {
              type: 'string',
              format: 'date-time',
              example: '2026-06-11T12:00:00.000Z',
            },
            message: {
              type: 'string',
              nullable: true,
              example: 'Looking for a flat near metro station.',
            },
            status: { type: 'string', example: 'NEW' },
            score: { type: 'integer', example: 82, minimum: 0, maximum: 100 },
            createdAt: { type: 'string', format: 'date-time', example: '2026-06-11T13:54:44.000Z' },
            updatedAt: { type: 'string', format: 'date-time', example: '2026-06-11T13:55:00.000Z' },
          },
        },
        LeadInput: {
          type: 'object',
          required: ['name', 'email', 'phone', 'source', 'location', 'propertyType', 'inquiryDate'],
          properties: {
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'johndoe@example.com' },
            phone: { type: 'string', example: '+919876543210' },
            source: { type: 'string', example: 'Google' },
            budgetInr: { type: 'number', nullable: true, example: 7500000 },
            location: { type: 'string', example: 'Mumbai' },
            propertyType: { type: 'string', example: '3 BHK Apartment' },
            inquiryDate: {
              type: 'string',
              format: 'date-time',
              example: '2026-06-11T12:00:00.000Z',
            },
            message: {
              type: 'string',
              nullable: true,
              example: 'Looking for a flat near metro station.',
            },
            status: { type: 'string', example: 'NEW' },
          },
        },
        LeadUpdateInput: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'johndoe@example.com' },
            phone: { type: 'string', example: '+919876543210' },
            source: { type: 'string', example: 'Google' },
            budgetInr: { type: 'number', nullable: true, example: 7500000 },
            location: { type: 'string', example: 'Mumbai' },
            propertyType: { type: 'string', example: '3 BHK Apartment' },
            inquiryDate: {
              type: 'string',
              format: 'date-time',
              example: '2026-06-11T12:00:00.000Z',
            },
            message: {
              type: 'string',
              nullable: true,
              example: 'Looking for a flat near metro station.',
            },
            status: { type: 'string', example: 'NEW' },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', example: 'admin' },
            password: { type: 'string', example: 'admin123' },
          },
        },
      },
    },
    paths: {
      '/api/auth/login': {
        post: {
          summary: 'Admin login to generate JWT token',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginInput' },
              },
            },
          },
          responses: {
            200: {
              description: 'Successful authentication',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Authentication successful' },
                      token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsIn...' },
                    },
                  },
                },
              },
            },
            400: { description: 'Validation failed' },
            401: { description: 'Invalid credentials' },
          },
        },
      },
      '/api/leads': {
        get: {
          summary: 'Retrieve paginated, sorted, and filtered leads',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          parameters: [
            {
              name: 'source',
              in: 'query',
              schema: { type: 'string' },
              description: 'Filter by lead source (e.g. Google, Referral)',
            },
            {
              name: 'minScore',
              in: 'query',
              schema: { type: 'integer', minimum: 0, maximum: 100 },
              description: 'Minimum lead score',
            },
            {
              name: 'maxScore',
              in: 'query',
              schema: { type: 'integer', minimum: 0, maximum: 100 },
              description: 'Maximum lead score',
            },
            {
              name: 'startDate',
              in: 'query',
              schema: { type: 'string', format: 'date' },
              description: 'Filter leads created/inquired on or after this date',
            },
            {
              name: 'endDate',
              in: 'query',
              schema: { type: 'string', format: 'date' },
              description: 'Filter leads created/inquired on or before this date',
            },
            {
              name: 'sortBy',
              in: 'query',
              schema: { type: 'string', enum: ['score', 'createdAt'], default: 'createdAt' },
              description: 'Sort criteria',
            },
            {
              name: 'order',
              in: 'query',
              schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
              description: 'Sort direction',
            },
            {
              name: 'page',
              in: 'query',
              schema: { type: 'integer', default: 1, minimum: 1 },
              description: 'Page number',
            },
            {
              name: 'pageSize',
              in: 'query',
              schema: { type: 'integer', default: 10, minimum: 1 },
              description: 'Records per page',
            },
          ],
          responses: {
            200: {
              description: 'Successful retrieval',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/Lead' },
                      },
                      pagination: {
                        type: 'object',
                        properties: {
                          page: { type: 'integer', example: 1 },
                          pageSize: { type: 'integer', example: 10 },
                          totalRecords: { type: 'integer', example: 45 },
                          totalPages: { type: 'integer', example: 5 },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
          },
        },
        post: {
          summary: 'Create a new lead',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LeadInput' },
              },
            },
          },
          responses: {
            201: {
              description: 'Lead created successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: '#/components/schemas/Lead' },
                    },
                  },
                },
              },
            },
            400: { description: 'Validation or payload error' },
            401: { description: 'Unauthorized' },
          },
        },
      },
      '/api/leads/{id}': {
        get: {
          summary: 'Get a lead by ID',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string', format: 'uuid' },
              description: 'The lead UUID',
            },
          ],
          responses: {
            200: {
              description: 'Successful retrieval',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: '#/components/schemas/Lead' },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            404: { description: 'Lead not found' },
          },
        },
        put: {
          summary: 'Update an existing lead',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string', format: 'uuid' },
              description: 'The lead UUID',
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LeadUpdateInput' },
              },
            },
          },
          responses: {
            200: {
              description: 'Lead updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      data: { $ref: '#/components/schemas/Lead' },
                    },
                  },
                },
              },
            },
            400: { description: 'Validation error' },
            401: { description: 'Unauthorized' },
            404: { description: 'Lead not found' },
          },
        },
        delete: {
          summary: 'Delete a lead',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string', format: 'uuid' },
              description: 'The lead UUID',
            },
          ],
          responses: {
            200: {
              description: 'Lead deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Lead deleted successfully' },
                      data: {
                        type: 'object',
                        properties: {
                          id: { type: 'string', format: 'uuid', example: 'd3b07384' },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            404: { description: 'Lead not found' },
          },
        },
      },
      '/api/leads/import': {
        post: {
          summary: 'Bulk import leads via CSV file upload',
          tags: ['Leads'],
          security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    file: {
                      type: 'string',
                      format: 'binary',
                      description: 'The CSV file containing lead records',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'CSV processing complete',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      successCount: { type: 'integer', example: 180 },
                      failureCount: { type: 'integer', example: 20 },
                      failures: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            row: { type: 'integer', example: 14 },
                            email: { type: 'string', example: 'bademail.com' },
                            message: { type: 'string', example: 'email: Invalid email address' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'No file uploaded or CSV parsing failed' },
            401: { description: 'Unauthorized' },
          },
        },
      },
    },
  },
  apis: [], // Defined statically above
};

export const swaggerSpec = swaggerJsdoc(options);
