
import express, { Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { registerRoutes } from './api';

dotenv.config();

// FIX: Explicitly define Express app type to aid type inference and prevent overload errors.
const app: Express = express();
const port = process.env.PORT || 3001;

export const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

registerRoutes(app);

app.listen(port, () => {
  console.log(`Backend server listening at http://localhost:${port}`);
});
