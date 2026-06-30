import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { formatDate, truncate } from '@/lib/utils';
import { FolderOpen, ArrowRight, FileText } from 'lucide-react';

export default async function CasesPage() {
  const cases = await prisma.case.findMany({
    orderBy: { date: 'desc' },
    include: {
      _count: { select: { contents: true } },
      contents: {
        where: { approved: true },
        select: { type: true },
      },
    },
  });

  const grouped = cases.reduce<Record<string, typeof cases>>((acc, c) => {
    const key = c.condition;
    if (!acc[key]) acc[key] = [];
    acc[key].push(c);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Casos Clínicos</h1>
          <p className="text-gray-500 mt-1">{cases.length} caso{cases.length !== 1 ? 's' : ''} importado{cases.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {cases.length === 0 ? (
        <div className="card p-12 text-center">
          <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-700 mb-1">Nenhum caso ainda</h3>
          <p className="text-gray-400 text-sm">Clique em &quot;Sincronizar Sheets&quot; na barra lateral para importar seus casos.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([condition, condCases]) => (
            <div key={condition} className="card overflow-hidden">
              <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-primary-600" />
                  <h2 className="font-semibold text-gray-900">{condition}</h2>
                </div>
                <span className="badge bg-primary-100 text-primary-700">
                  {condCases.length} caso{condCases.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="divide-y divide-gray-50">
                {condCases.map((c) => (
                  <Link
                    key={c.id}
                    href={`/cases/${c.id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-700 truncate">{truncate(c.history, 80)}</div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-gray-400">{formatDate(c.date)}</span>
                        {c.contents.length > 0 && (
                          <div className="flex gap-1">
                            {c.contents.map((ct) => (
                              <span key={ct.type} className="badge bg-green-100 text-green-700 text-xs">
                                ✓ {ct.type}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500 flex-shrink-0 ml-4 transition-colors" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
