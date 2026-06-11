import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { swaggerSpec } from './docs/swagger';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Global Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger OpenAPI documentation UI route
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health Check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    env: config.nodeEnv,
  });
});

// Main API routes
app.use('/api', routes);

// Global centralized error handling middleware (MUST be registered last)
app.use(errorHandler);

// Start server listening only if not in testing mode
if (config.nodeEnv !== 'test') {
  app.listen(config.port, () => {
    console.log(`🚀 Server successfully launched in [${config.nodeEnv}] mode`);
    console.log(`🔌 Address: http://localhost:${config.port}`);
    console.log(`📄 Swagger UI: http://localhost:${config.port}/api-docs`);
    console.log(`🩺 Health Check: http://localhost:${config.port}/health`);
  });
}

export default app;
