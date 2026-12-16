import { randomInt } from 'crypto';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { createAuthToken } from '../utils/jwt';
import { prisma } from '../utils/prisma';

const registerSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  phone: z.string().trim().min(7).max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

function isUniqueConstraintOn(error: unknown, field: string): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }

  const target = error.meta?.target;
  return Array.isArray(target)
    ? target.includes(field)
    : typeof target === 'string' && target.includes(field);
}

function generateAccountNumber(): string {
  return String(randomInt(100_000_000_000, 1_000_000_000_000));
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Invalid registration details',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  let passwordHash: string;
  try {
    passwordHash = await bcrypt.hash(parsed.data.password, 12);
  } catch (error) {
    console.error('Password hashing failed:', error);
    res.status(500).json({ message: 'Unable to register user' });
    return;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const user = await prisma.user.create({
        data: {
          email: parsed.data.email,
          phone: parsed.data.phone,
          passwordHash,
          accounts: {
            create: {
              accountNumber: generateAccountNumber(),
            },
          },
        },
        select: {
          id: true,
          email: true,
          phone: true,
          createdAt: true,
          accounts: {
            select: {
              accountNumber: true,
              balance: true,
              currency: true,
            },
          },
        },
      });

      res.status(201).json({ user });
      return;
    } catch (error) {
      if (isUniqueConstraintOn(error, 'accountNumber') && attempt < 4) {
        continue;
      }

      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        res.status(409).json({ message: 'Email, phone, or account number is already in use' });
        return;
      }

      console.error('Registration failed:', error);
      res.status(500).json({ message: 'Unable to register user' });
      return;
    }
  }

  console.error('Registration failed: could not generate a unique account number');
  res.status(500).json({ message: 'Unable to create a unique account number' });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Invalid login details',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    res.json({
      token: createAuthToken(user.id),
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ message: 'Unable to log in' });
  }
}
