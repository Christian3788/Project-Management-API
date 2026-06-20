import bcrypt from 'bcrypt';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { RefreshToken } from '../models/RefreshToken';
import { User, UserRole } from '../models/User';

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';

const createAccessToken = (user: User) => {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET || 'supersecretjwt',
    { expiresIn: ACCESS_TTL }
  );
};

const createRefreshToken = () => {
  return jwt.sign({}, process.env.REFRESH_TOKEN_SECRET || 'supersecretrefresh', { expiresIn: REFRESH_TTL });
};

export const register = async (req: Request, res: Response) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const userRepository = AppDataSource.getRepository(User);
  const existingUser = await userRepository.findOneBy({ email });

  if (existingUser) {
    return res.status(409).json({ message: 'Email already in use.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = userRepository.create({
    email,
    passwordHash,
    role: role && ['Admin', 'Manager', 'User'].includes(role) ? (role as UserRole) : 'User',
  });
  await userRepository.save(user);

  return res.status(201).json({ id: user.id, email: user.email, role: user.role });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const userRepository = AppDataSource.getRepository(User);
  const user = await userRepository.findOneBy({ email });

  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken();

  const tokenRepository = AppDataSource.getRepository(RefreshToken);
  const refreshTokenRecord = tokenRepository.create({
    token: refreshToken,
    user,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  await tokenRepository.save(refreshTokenRecord);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken, expiresIn: ACCESS_TTL });
};

export const refresh = async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return res.status(401).json({ message: 'Missing refresh token.' });
  }

  try {
    jwt.verify(token, process.env.REFRESH_TOKEN_SECRET || 'supersecretrefresh');
  } catch (error) {
    return res.status(401).json({ message: 'Invalid refresh token.' });
  }

  const tokenRepository = AppDataSource.getRepository(RefreshToken);
  const stored = await tokenRepository.findOne({
    where: { token },
    relations: ['user'],
  });

  if (!stored || stored.expiresAt < new Date()) {
    return res.status(401).json({ message: 'Refresh token expired or not found.' });
  }

  const accessToken = createAccessToken(stored.user);
  const refreshToken = createRefreshToken();

  stored.token = refreshToken;
  stored.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await tokenRepository.save(stored);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken, expiresIn: ACCESS_TTL });
};
