import dotenv from 'dotenv';
import Joi from 'joi';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envVarsSchema = Joi.object()
  .keys({
    NODE_ENV: Joi.string().valid('production', 'development', 'test').default('development'),
    PORT: Joi.number().default(3000),
    CORS_ORIGIN: Joi.string().default('http://localhost:3000,http://localhost:8080'),
    JWT_SECRET: Joi.string().required().description('JWT signing secret key'),
    JWT_EXPIRES_IN: Joi.string().default('24h'),
    MONGODB_URI: Joi.string().required().description('MongoDB URI connection string'),
    REDIS_HOST: Joi.string().required().description('Redis host server address'),
    REDIS_PORT: Joi.number().default(6379),
    REDIS_PASSWORD: Joi.string().allow('').default(''),
  })
  .unknown();

const { value: envVars, error } = envVarsSchema.prefs({ errors: { label: 'key' } }).validate(process.env);

if (error) {
  console.error(`Environment validation failed: ${error.message}`);
  process.exit(1);
}

export default {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  corsOrigin: envVars.CORS_ORIGIN.split(','),
  jwt: {
    secret: envVars.JWT_SECRET,
    expiresIn: envVars.JWT_EXPIRES_IN,
  },
  mongodb: {
    uri: envVars.MONGODB_URI,
  },
  redis: {
    host: envVars.REDIS_HOST,
    port: envVars.REDIS_PORT,
    password: envVars.REDIS_PASSWORD,
  },
};
