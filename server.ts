import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import env from './src/config/env.ts';
import { seedDatabase } from './src/database/seed.ts';
import authRoutes from './src/routes/authRoutes.ts';
import productRoutes from './src/routes/productRoutes.ts';
import orderRoutes from './src/routes/orderRoutes.ts';
import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.ts';

const app = express();

// Trust reverse proxy headers in hosted environments
app.set('trust proxy', 1);

// Initialize SQLite schema and sample data
seedDatabase();

// Core middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Security header
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

// Serve generated product assets and static HTML5/CSS3/Vanilla JS frontend
app.use('/src/assets', express.static(path.resolve(process.cwd(), 'src/assets')));
app.use(express.static(path.resolve(process.cwd(), 'public')));

// API Routes
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// 404 & Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Velora Store running at http://localhost:${env.port}`);
});

export default app;
