import express from 'express';
import pool from './config/database.js';
import errorHandler from './middleware/errorHandler.js';
import corsForFrontend from './middleware/cors.js';
import { authenticate } from './middleware/auth.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import reservationRouter from './routes/reservations.js';
import availabilityRouter from './routes/availability.js';
import { resourceRouters } from './routes/resources.js';

const app = express();
app.disable('x-powered-by');
app.use(corsForFrontend);
app.use(express.json({ limit: '1mb' }));
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api', authenticate);
app.use('/api/reservations', reservationRouter);
app.use('/api/parking-availability', availabilityRouter);
for (const [path, router] of resourceRouters) app.use(path, router);
app.use((req, res) => res.status(404).json({ error: { message: 'Route not found' } }));
app.use(errorHandler);
export async function closeDatabase(){await pool.end()}
export default app;


