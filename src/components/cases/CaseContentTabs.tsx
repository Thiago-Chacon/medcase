'use client';

import { useState, useCallback } from 'react';
import {
  FileText, GitBranch, BookOpen, Network, Share2, Library,
  Sparkles, RotateCcw, Check, Edit3, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { cn, CONTENT_TYPE_LABELS } from '@/lib/utils';
import { FlashcardComponent } from '@/components/content/FlashcardComponent';
import { MermaidChart } from '@/components/content/MermaidChart';
import { MarkdownContent } from '@/components/content/MarkdownContent';
import { ArticleCard } from '@/components/literature/ArticleCard';
import { useToast } from '@/components/ui/ToastProvider';
import type { Article } from '@/lib/literature';

type ContentType = 'summary' | 'flowchart' | 'flashcards' | 'mindmap' | 'social';

interface Content {
  id: string;
  type: string;
  body: string;
  approved: boolean;
  createdAt: string;
}

interface CaseContentTabsProps {
  caseId: string;
  condition: string;
  initialContents: Content[];
}

const TABS = [
  { key: 'summary', label: 'Resumo', icon: FileText },
  { key: 'flowchart', label: 'Fluxograma', icon: GitBranch },
  { key: 'flashcards', label: 'Flashcards', icon: BookOpen },
  { key: 'mindmap', label: 'Mapa Mental', icon: Network },
  { key: 'social', label: 'Redes Sociais', icon: Share2 },
  { key: 'literature', label: 'Literatura', icon: Library },
] as const;

type TabKey = typeof TABS[number]['key'];

export function CaseContentTabs({ caseId, condition, initialContents }: CaseContentTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('summary');
  const [contents, setContents] = useState<Content[]>(initialContents);
  const [generating, setGenerating] = useState<ContentType | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [literature, setLiterature] = useState<{ articles: Article[]; source: string; fromCache: boolean } | null>(null);
  const [loadingLit, setLoadingLit] = useState(false);
  const { showToast } = useToast();

  function getContent(type: string) {
    return contents
      .filter((c) => c.type === type)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  }

  async function handleGenerate(type: ContentType) {
    setGenerating(type);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId, type }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Erro na geração');
      const newContent = await res.json();
      setContents((prev) => [...prev, newContent]);
      showToast('Conteúdo gerado com sucesso!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setGenerating(null);
    }
  }

  async function handleApprove(contentId: string, approved: boolean) {
    setSaving(true);
    try {
      const res = await fetch(`/api/contents/${contentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved }),
      });
      const updated = await res.json();
      setContents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(approved ? 'Conteúdo aprovado!' : 'Aprovação removida', 'success');
    } catch {
      showToast('Erro ao salvar', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(contentId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/contents/${contentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: editBody }),
      });
      const updated = await res.json();
      setContents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditing(null);
      showToast('Conteúdo salvo!', 'success');
    } catch {
      showToast('Erro ao salvar', 'error');
    } finally {
      setSaving(false);
    }
  }

  const fetchLiterature = useCallback(async (refresh = false) => {
    setLoadingLit(true);
    try {
      const url = `/api/literature/${encodeURIComponent(condition)}${refresh ? '?refresh=true' : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error((await res.json()).error);
      const data = await res.json();
      setLiterature(data);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoadingLit(false);
    }
  }, [condition, showToast]);

  function renderContent(type: ContentType) {
    const content = getContent(type);

    return (
      <div className="space-y-4">
        {/* Action bar */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            {content && !content.approved && (
              <span className="badge bg-orange-100 text-orange-700">Rascunho</span>
            )}
            {content?.approved && (
              <span className="badge bg-green-100 text-green-700">✓ Aprovado</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {content && editing !== content.id && (
              <button
                onClick={() => { setEditing(content.id); setEditBody(content.body); }}
                className="btn-ghost text-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Editar
              </button>
            )}
            {content && (
              <button
                onClick={() => handleApprove(content.id, !content.approved)}
                disabled={saving}
                className={cn('btn-ghost text-sm', content.approved ? 'text-orange-600' : 'text-green-600')}
              >
                <Check className="w-3.5 h-3.5" />
                {content.approved ? 'Remover aprovação' : 'Aprovar'}
              </button>
            )}
            <button
              onClick={() => handleGenerate(type)}
              disabled={generating === type}
              className="btn-primary text-sm"
            >
              {generating === type ? (
                <><RotateCcw className="w-3.5 h-3.5 animate-spin" /> Gerando...</>
              ) : content ? (
                <><RotateCcw className="w-3.5 h-3.5" /> Regenerar</>
              ) : (
                <><Sparkles className="w-3.5 h-3.5" /> Gerar com IA</>
              )}
            </button>
          </div>
        </div>

        {/* Content display or editor */}
        {!content && !generating && (
          <div className="text-center py-16 text-gray-400">
            <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">Nenhum conteúdo ainda</p>
            <p className="text-sm mt-1">Clique em &quot;Gerar com IA&quot; para criar</p>
          </div>
        )}

        {generating === type && (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-3" />
            <p className="text-gray-500">Gerando conteúdo com Claude AI...</p>
            <p className="text-xs text-gray-400 mt-1">Isso pode levar alguns segundos</p>
          </div>
        )}

        {content && editing === content.id && (
          <div className="space-y-3">
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full h-64 input font-mono text-sm resize-y"
            />
            <div className="flex gap-2">
              <button onClick={() => handleSaveEdit(content.id)} disabled={saving} className="btn-primary text-sm">
                {saving ? 'Salvando...' : 'Salvar edição'}
              </button>
              <button onClick={() => setEditing(null)} className="btn-secondary text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {content && editing !== content.id && !generating && (
          <div className="card p-5">
            {type === 'flowchart' ? (
              <MermaidChart chart={content.body} />
            ) : type === 'flashcards' ? (
              <FlashcardComponent body={content.body} />
            ) : (
              <MarkdownContent content={content.body} />
            )}
          </div>
        )}
      </div>
    );
  }

  function renderLiterature() {
    return (
      <div className="space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">
            <strong>Fontes externas</strong> — Verifique o acesso completo ao artigo no site original.
            Os resumos e dados são provenientes do PubMed ou OpenEvidence.
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            {literature && (
              <span className="text-sm text-gray-500">
                {literature.articles.length} artigo{literature.articles.length !== 1 ? 's' : ''} encontrado{literature.articles.length !== 1 ? 's' : ''}
                {literature.fromCache && <span className="text-xs ml-1 text-gray-400">(em cache)</span>}
                <span className={`badge ml-2 ${literature.source === 'openevidence' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  via {literature.source === 'openevidence' ? 'OpenEvidence' : 'PubMed'}
                </span>
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {!literature && (
              <button onClick={() => fetchLiterature()} disabled={loadingLit} className="btn-primary text-sm">
                {loadingLit ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Buscando...</> : <><Library className="w-3.5 h-3.5" /> Buscar literatura</>}
              </button>
            )}
            {literature && (
              <button onClick={() => fetchLiterature(true)} disabled={loadingLit} className="btn-secondary text-sm">
                <RefreshCw className={cn('w-3.5 h-3.5', loadingLit && 'animate-spin')} />
                Atualizar
              </button>
            )}
          </div>
        </div>

        {loadingLit && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">Buscando artigos científicos...</p>
          </div>
        )}

        {!literature && !loadingLit && (
          <div className="text-center py-16 text-gray-400">
            <Library className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">Clique em &quot;Buscar literatura&quot;</p>
            <p className="text-sm mt-1">Artigos reais do PubMed / OpenEvidence</p>
          </div>
        )}

        {literature && literature.articles.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p>Nenhum artigo encontrado para &quot;{condition}&quot;</p>
          </div>
        )}

        {literature && (
          <div className="space-y-3">
            {literature.articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Tab bar */}
      <div className="flex overflow-x-auto border-b border-gray-200 mb-6 -mx-6 px-6">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
              activeTab === key
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {key !== 'literature' && getContent(key)?.approved && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 ml-0.5" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'literature'
        ? renderLiterature()
        : renderContent(activeTab as ContentType)}
    </div>
  );
}
