import { NextRequest, NextResponse } from 'next/server';
import { getLiterature } from '@/lib/literature';

export async function GET(
  request: NextRequest,
  { params }: { params: { condition: string } }
) {
  const condition = decodeURIComponent(params.condition);
  const forceRefresh = request.nextUrl.searchParams.get('refresh') === 'true';

  try {
    const result = await getLiterature(condition, forceRefresh);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Erro ao buscar literatura:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
