import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json();
  const { body: contentBody, approved } = body as { body?: string; approved?: boolean };

  const updated = await prisma.caseContent.update({
    where: { id: params.id },
    data: {
      ...(contentBody !== undefined && { body: contentBody }),
      ...(approved !== undefined && { approved }),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.caseContent.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
