import { NextRequest, NextResponse } from 'next/server';
import { importCases } from '@/lib/importer';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 });
    }

    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/csv',
    ];

    if (!allowed.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um arquivo .xlsx, .xls ou .csv' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await importCases(buffer);

    return NextResponse.json({
      success: true,
      imported: result.imported,
      skipped: result.skipped,
      message: `${result.imported} caso(s) importado(s) com sucesso.${result.skipped > 0 ? ` ${result.skipped} linha(s) ignorada(s).` : ''}`,
    });
  } catch (error) {
    console.error('Erro no import:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Erro ao processar arquivo' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
