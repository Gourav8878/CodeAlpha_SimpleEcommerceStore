import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import db from '../database/db.ts';
import env from '../config/env.ts';
import type { AuthenticatedRequest, AuthUser } from '../middleware/authMiddleware.ts';
import { isValidEmail, sanitizeString } from '../utils/validators.ts';

function createAuthToken(userId: number): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId }, env.jwtSecret, options);
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  return req.secure;
}

function setAuthCookie(req: Request, res: Response, token: string): void {
  const https = isHttpsRequest(req);
  const maxAgeSeconds = 7 * 24 * 60 * 60;
  const parts = [
    `velora_token=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
  ];

  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAuthCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const parts = ['velora_token=', 'Path=/', 'Max-Age=0', 'HttpOnly'];

  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const name = sanitizeString(req.body?.name);
    const email = sanitizeString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);

    const user = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid) as AuthUser;

    const token = createAuthToken(user.id);
    setAuthCookie(req, res, token);

    res.status(201).json({
      message: 'Account created successfully.',
      user,
      token,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = sanitizeString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const userRecord = db
      .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
      .get(email) as (AuthUser & { password_hash: string }) | undefined;

    if (!userRecord) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, userRecord.password_hash);
    if (!passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user: AuthUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };

    const token = createAuthToken(user.id);
    setAuthCookie(req, res, token);

    res.status(200).json({
      message: 'Logged in successfully.',
      user,
      token,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(req: Request, res: Response): void {
  clearAuthCookie(req, res);
  res.status(200).json({ message: 'Logged out successfully.' });
}

export function getCurrentUser(req: AuthenticatedRequest, res: Response): void {
  res.status(200).json({ user: req.user });
}
