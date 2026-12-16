import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';

const transferSchema = z.object({
  toAccountNumber: z.string().trim().min(1, 'Recipient account number is required'),
  amount: z
    .union([
      z.string().trim(),
      z.number().finite().transform((value) => String(value)),
    ])
    .pipe(
      z
        .string()
        .regex(
          /^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/,
          'Amount must be positive and have no more than 4 decimal places',
        )
        .refine(
          (amount) => new Prisma.Decimal(amount).greaterThan(0),
          'Amount must be greater than zero',
        ),
    ),
});

class TransferError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TransferError';
  }
}

export async function transfer(req: Request, res: Response): Promise<void> {
  if (!req.userId) {
    res.status(401).json({ message: 'Authentication is required' });
    return;
  }

  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Invalid transfer details',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const amount = new Prisma.Decimal(parsed.data.amount);

  try {
    const completedTransfer = await prisma.$transaction(async (transaction) => {
      const sender = await transaction.account.findFirst({
        where: {
          userId: req.userId,
          status: 'active',
        },
        orderBy: { id: 'asc' },
        select: {
          id: true,
          accountNumber: true,
        },
      });

      if (!sender) {
        throw new TransferError('No active sender account was found', 404);
      }

      const receiver = await transaction.account.findUnique({
        where: { accountNumber: parsed.data.toAccountNumber },
        select: {
          id: true,
          accountNumber: true,
          status: true,
        },
      });

      if (!receiver || receiver.status !== 'active') {
        throw new TransferError('Recipient account was not found or is inactive', 404);
      }

      if (sender.id === receiver.id) {
        throw new TransferError('You cannot transfer money to your own account', 400);
      }

      const debit = await transaction.account.updateMany({
        where: {
          id: sender.id,
          status: 'active',
          balance: { gte: amount },
        },
        data: {
          balance: { decrement: amount },
        },
      });

      if (debit.count !== 1) {
        throw new TransferError('Insufficient funds', 400);
      }

      const credit = await transaction.account.updateMany({
        where: {
          id: receiver.id,
          status: 'active',
        },
        data: {
          balance: { increment: amount },
        },
      });

      if (credit.count !== 1) {
        throw new TransferError('Recipient account is no longer active', 409);
      }

      const referenceCode = `TRF-${randomUUID().replace(/-/g, '').toUpperCase()}`;
      const record = await transaction.transaction.create({
        data: {
          fromAccountId: sender.id,
          toAccountId: receiver.id,
          amount,
          status: 'completed',
          referenceCode,
        },
        select: {
          amount: true,
          status: true,
          referenceCode: true,
          createdAt: true,
        },
      });

      return {
        ...record,
        amount: record.amount.toString(),
        fromAccountNumber: sender.accountNumber,
        toAccountNumber: receiver.accountNumber,
      };
    });

    res.status(201).json({
      message: 'Transfer completed successfully',
      transaction: completedTransfer,
    });
  } catch (error) {
    if (error instanceof TransferError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }

    console.error('Transfer failed:', error);
    res.status(500).json({ message: 'Transfer could not be completed' });
  }
}
