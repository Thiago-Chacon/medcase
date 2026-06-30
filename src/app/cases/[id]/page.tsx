import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Stethoscope, ClipboardList, TrendingUp } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { CaseContentTabs } from '@/components/cases/CaseContentTabs';

export default async function CasePage({ params }: { params: { id: string } }) {
  const caseData = await prisma.case.findUnique({
    where: { id: params.id },
    include: {
      contents: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!caseData) notFound();

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link href="/cases" className="btn-ghost text-sm -ml-2 w-fit">
        <ArrowLeft className="w-4 h-4" />
        Voltar aos casos
      </Link>

      {/* Case header */}
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge bg-primary-100 text-primary-700 text-xs">
                <Calendar className="w-3 h-3 mr-1" />
                {formatDate(caseData.date)}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mt-2">{caseData.condition}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Stethoscope className="w-4 h-4 text-primary-600" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">História Clínica</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{caseData.history}</p>
          </div>

          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <ClipboardList className="w-4 h-4 text-green-600" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">O que foi feito</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{caseData.treatment}</p>
          </div>

          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-orange-500" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Como melhorar</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{caseData.improvement}</p>
          </div>
        </div>
      </div>

      {/* Content tabs */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Conteúdo Educacional</h2>
        <p className="text-sm text-gray-400 mb-6">
          Tabs 1–5 gerados por IA (Claude) · Tab Literatura mostra artigos reais do PubMed/OpenEvidence
        </p>

        <CaseContentTabs
          caseId={caseData.id}
          condition={caseData.condition}
          initialContents={caseData.contents.map((c) => ({
            ...c,
            createdAt: c.createdAt.toISOString(),
          }))}
        />
      </div>
    </div>
  );
}
