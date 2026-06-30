import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import {
  Users,
  Layers,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { formatDate, formatDateTime, truncate } from '@/lib/utils';

async function getDashboardData() {
  const [totalCases, conditions, recentCases, lastSync] = await Promise.all([
    prisma.case.count(),
    prisma.case.groupBy({
      by: ['condition'],
      _count: { condition: true },
      orderBy: { _count: { condition: 'desc' } },
      take: 5,
    }),
    prisma.case.findMany({
      orderBy: { date: 'desc' },
      take: 8,
      select: {
        id: true,
        date: true,
        condition: true,
        history: true,
        _count: { select: { contents: true } },
      },
    }),
    prisma.syncLog.findFirst({ orderBy: { createdAt: 'desc' } }),
  ]);

  const uniqueConditions = await prisma.case.groupBy({
    by: ['condition'],
    _count: { condition: true },
  });

  return { totalCases, conditions, recentCases, lastSync, uniqueConditionsCount: uniqueConditions.length };
}

const conditionColors = [
  'bg-blue-100 text-blue-700',
  'bg-purple-100 text-purple-700',
  'bg-green-100 text-green-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
];

export default async function DashboardPage() {
  const { totalCases, conditions, recentCases, lastSync, uniqueConditionsCount } =
    await getDashboardData();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Visão geral dos seus casos clínicos</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-primary-600" />
            </div>
            <span className="text-sm text-gray-500 font-medium">Total de Casos</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{totalCases}</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm text-gray-500 font-medium">Condições Únicas</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{uniqueConditionsCount}</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-sm text-gray-500 font-medium">Última Sincronização</span>
          </div>
          <div className="text-sm font-semibold text-gray-900">
            {lastSync ? formatDateTime(lastSync.createdAt) : 'Nunca sincronizado'}
          </div>
          {lastSync && (
            <div className={`text-xs mt-1 ${lastSync.status === 'success' ? 'text-green-600' : 'text-orange-600'}`}>
              {lastSync.message}
            </div>
          )}
        </div>
      </div>

      {/* Top conditions + Recent cases */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top conditions */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary-600" />
            <h2 className="font-semibold text-gray-900">Top Condições</h2>
          </div>
          {conditions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Nenhum dado. Clique em &quot;Sincronizar Sheets&quot; para importar.
            </p>
          ) : (
            <div className="space-y-3">
              {conditions.map((c, i) => (
                <Link
                  key={c.condition}
                  href={`/search?q=${encodeURIComponent(c.condition)}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`badge ${conditionColors[i]}`}>{i + 1}º</span>
                    <span className="text-sm font-medium text-gray-800">{c.condition}</span>
                  </div>
                  <span className="text-sm text-gray-400">{c._count.condition} caso{c._count.condition > 1 ? 's' : ''}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent cases */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Últimos Atendimentos</h2>
            </div>
            <Link href="/cases" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              Ver todos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentCases.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Nenhum caso importado ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {recentCases.map((c) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-gray-900 truncate">{c.condition}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{truncate(c.history, 60)}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                    <span className="text-xs text-gray-400">{formatDate(c.date)}</span>
                    <ArrowRight className="w-3 h-3 text-gray-300 group-hover:text-primary-500 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
