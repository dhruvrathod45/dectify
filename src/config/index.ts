import dotenv from 'dotenv';
import { z } from 'zod';

// Load environmental variables
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid connection string'),
  API_KEY: z.string().min(1, 'API_KEY is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  ADMIN_USERNAME: z.string().default('admin'),
  ADMIN_PASSWORD: z.string().default('admin123'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Environment configuration validation failed:', parsedEnv.error.format());
  process.exit(1);
}

export const config = {
  port: parsedEnv.data.PORT,
  databaseUrl: parsedEnv.data.DATABASE_URL,
  apiKey: parsedEnv.data.API_KEY,
  jwtSecret: parsedEnv.data.JWT_SECRET,
  adminUsername: parsedEnv.data.ADMIN_USERNAME,
  adminPassword: parsedEnv.data.ADMIN_PASSWORD,
  nodeEnv: parsedEnv.data.NODE_ENV,
  scoring: {
    weights: {
      budgetFit: 0.4,
      engagement: 0.3,
      sourceQuality: 0.3,
    },
    budgetFit: {
      preferredMin: 5000000,
      preferredMax: 20000000,
      hardMin: 2500000,
      hardMax: 30000000,
      scorePreferred: 100,
      scoreZero: 0,
      scoreInvalid: 50,
    },
    engagement: {
      recencyDaysMaxScore: 7,
      recencyDaysMinScore: 60,
      recencyMaxScore: 80,
      recencyMinScore: 0,
      messageBoost: 20,
      maxScore: 100,
    },
    sourceQuality: {
      referral: 100,
      google: 80,
      walkIn: 70,
      facebook: 60,
      other: 40,
      unknown: 40,
    },
  },
};
