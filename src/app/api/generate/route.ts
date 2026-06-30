import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateContent } from '@/lib/claude';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { caseId, type } = body as { caseId: string; type: string };

  if (!caseId || !type) {
    return NextResponse.json({ error: 'caseId e type são obrigatórios' }, { status: 400 });
  }

  const validTypes = ['summary', 'flowchart', 'flashcards', 'mindmap', 'social'];
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 });
  }

  const caseData = await prisma.case.findUnique({ where: { id: caseId } });
  if (!caseData) {
    return NextResponse.json({ error: 'Caso não encontrado' }, { status: 404 });
  }

  const body_text = await generateContent(
    type,
    caseData.condition,
    caseData.history,
    caseData.treatment,
    caseData.improvement
  );

  const content = await prisma.caseContent.create({
    data: {
      caseId,
      type,
      body: body_text,
      approved: false,
    },
  });

  return NextResponse.json(content);
}
