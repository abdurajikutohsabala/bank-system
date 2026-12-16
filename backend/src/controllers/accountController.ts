import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

export async function getBalance(req: Request, res: Response): Promise<void> {
  if (!req.userId) {
    res.status(401).json({ message: 'Authentication is required' });
    return;
  }

  try {
    const account = await prisma.account.findFirst({
      where: {
        userId: req.userId,
        status: 'active',
      },
      orderBy: { id: 'asc' },
      select: {
        accountNumber: true,
        balance: true,
        currency: true,
      },
    });

    if (!account) {
      res.status(404).json({ message: 'No active account was found' });
      return;
    }

    res.json({
      accountNumber: account.accountNumber,
      balance: account.balance.toString(),
      currency: account.currency,
    });
  } catch (error) {
    console.error('Unable to fetch account balance:', error);
    res.status(500).json({ message: 'Unable to fetch account balance' });
  }
}
