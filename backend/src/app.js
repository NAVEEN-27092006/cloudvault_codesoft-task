import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import fileRoutes from './routes/file.routes.js';

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({ origin: env.clientOrigins, methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (request, response) => response.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;

