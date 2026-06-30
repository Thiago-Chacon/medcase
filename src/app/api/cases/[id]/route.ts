import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const caseData = await prisma.case.findUnique({
    where: { id: params.id },
    include: {
      contents: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!caseData) {
    return NextResponse.json({ error: 'Caso não encontrado' }, { status: 404 });
  }

  return NextResponse.json(caseData);
}
