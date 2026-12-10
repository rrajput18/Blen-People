import express from 'express';
import cors from 'cors';
import env, { validateEnv } from './config/env.js';
import connectDB from './config/db.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

// CORS configuration
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api', routes);

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Welcome to BLEN People API',
    data: { health: '/api/health' },
  });
});

// Centralized 404 & error handlers
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  validateEnv();
  await connectDB();

  app.listen(env.port, () => {
    console.log(`[SERVER] BLEN People backend running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((err) => {
  console.error('[FATAL] Failed to start server:', err.message);
  process.exit(1);
});

export default app;
