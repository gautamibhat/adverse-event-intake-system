import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import caseRoutes from './routes/caseRoutes.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ae-assist-backend' });
});

app.use('/api/v1/cases', caseRoutes);

// TODO: add dedicated routes for follow-up requests and attachments.

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
