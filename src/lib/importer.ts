import * as XLSX from 'xlsx';
import { prisma } from './prisma';

interface ParsedRow {
  date: string;
  condition: string;
  history: string;
  treatment: string;
  improvement: string;
}

function parseDate(value: unknown): Date {
  if (!value) return new Date();

  // Número serial do Excel
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) return new Date(date.y, date.m - 1, date.d);
  }

  const str = String(value).trim();

  // DD/MM/YYYY
  const brMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (brMatch) {
    return new Date(`${brMatch[3]}-${brMatch[2].padStart(2, '0')}-${brMatch[1].padStart(2, '0')}`);
  }

  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function parseSpreadsheet(buffer: Buffer): ParsedRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // Ignora linha de cabeçalho (linha 0) se a coluna B não parece uma condição clínica
  const startRow = rows.length > 1 && isHeaderRow(rows[0]) ? 1 : 0;

  return rows
    .slice(startRow)
    .filter((row) => row[1]) // condição obrigatória
    .map((row) => ({
      date: toString(row[0]),
      condition: toString(row[1]),
      history: toString(row[2]),
      treatment: toString(row[3]),
      improvement: toString(row[4]),
    }));
}

function isHeaderRow(row: unknown[]): boolean {
  const first = toString(row[0]).toLowerCase();
  return ['data', 'date', 'a'].includes(first);
}

export async function importCases(buffer: Buffer): Promise<{ imported: number; skipped: number }> {
  const rows = parseSpreadsheet(buffer);

  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    if (!row.condition) { skipped++; continue; }

    try {
      const caseDate = parseDate(row.date);

      // Evita duplicatas: mesma condição + mesmo dia + mesmo início de história
      const historyKey = row.history.substring(0, 80);
      const dayStart = new Date(caseDate.getFullYear(), caseDate.getMonth(), caseDate.getDate());
      const dayEnd = new Date(dayStart.getTime() + 86400000);

      const existing = await prisma.case.findFirst({
        where: {
          condition: row.condition,
          date: { gte: dayStart, lt: dayEnd },
          history: { startsWith: historyKey.substring(0, 30) },
        },
        select: { id: true },
      });

      if (existing) {
        await prisma.case.update({
          where: { id: existing.id },
          data: {
            history: row.history,
            treatment: row.treatment,
            improvement: row.improvement,
          },
        });
      } else {
        await prisma.case.create({
          data: {
            date: caseDate,
            condition: row.condition,
            history: row.history,
            treatment: row.treatment,
            improvement: row.improvement,
          },
        });
      }
      imported++;
    } catch {
      skipped++;
    }
  }

  await prisma.syncLog.create({
    data: {
      status: 'success',
      message: `Upload: ${imported} importado(s), ${skipped} ignorado(s).`,
      rowsSync: imported,
    },
  });

  return { imported, skipped };
}
