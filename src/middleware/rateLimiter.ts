import { NextFunction, Request, Response } from 'express';
import { redis } from '../config/redis';

const AUTH_LIMIT = 5;
const GENERAL_LIMIT = 100;
const WINDOW_SECONDS = 15 * 60;

export const rateLimiter = async (req: Request, res: Response, next: NextFunction) => {
  const isAuthRoute = req.path.startsWith('/api/v1/auth');
  const limit = isAuthRoute ? AUTH_LIMIT : GENERAL_LIMIT;
  const bucket = `rate:${req.ip}:${isAuthRoute ? 'auth' : 'general'}`;

  const current = await redis.incr(bucket);
  if (current === 1) {
    await redis.expire(bucket, WINDOW_SECONDS);
  }

  const ttl = await redis.ttl(bucket);
  const remaining = Math.max(0, limit - current);

  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', remaining);
  res.setHeader('Retry-After', ttl);

  if (current > limit) {
    return res.status(429).json({ message: 'Too many requests. Please try again later.' });
  }

  next();
};
