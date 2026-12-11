import express from 'express';
import cors from 'cors';
import env, { validateEnv } from './config/env.js';
import connectDB from './config/db.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

const allowedOrigins = (env.clientUrl || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure DB connection on serverless cold starts
app.use(async (_req, _res, next) => {
  try {
    validateEnv();
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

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

if (!process.env.VERCEL) {
  const startServer = async () => {
    validateEnv();
    await connectDB();

    app.listen(env.port, () => {
      console.log(
        `[SERVER] BLEN People backend running on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });
  };

  startServer().catch((err) => {
    console.error('[FATAL] Failed to start server:', err.message);
    process.exit(1);
  });
}

export default app;
