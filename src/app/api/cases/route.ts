import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const q = searchParams.get('q') || '';
  const skip = (page - 1) * limit;

  const where = q
    ? {
        OR: [
          { condition: { contains: q } },
          { history: { contains: q } },
        ],
      }
    : {};

  const [cases, total] = await Promise.all([
    prisma.case.findMany({
      where,
      orderBy: { date: 'desc' },
      skip,
      take: limit,
      include: {
        _count: { select: { contents: true } },
        contents: {
          where: { approved: true },
          select: { type: true },
        },
      },
    }),
    prisma.case.count({ where }),
  ]);

  return NextResponse.json({
    cases,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
}
