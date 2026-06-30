import { ExternalLink } from 'lucide-react';
import type { Article } from '@/lib/literature';

export function ArticleCard({ article }: { article: Article }) {
  return (
    <div className="card p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-primary-700 hover:text-primary-900 hover:underline flex items-start gap-1.5 group"
          >
            <span className="leading-snug">{article.title}</span>
            <ExternalLink className="w-3 h-3 flex-shrink-0 mt-0.5 opacity-60 group-hover:opacity-100" />
          </a>

          {article.authors.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              {article.authors.slice(0, 4).join(', ')}
              {article.authors.length > 4 && ' et al.'}
            </p>
          )}

          <div className="flex items-center gap-2 mt-1.5">
            {article.journal && (
              <span className="text-xs text-gray-600 italic">{article.journal}</span>
            )}
            {article.year && (
              <span className="text-xs text-gray-400">• {article.year}</span>
            )}
            <span className={`badge text-xs ${
              article.source === 'openevidence'
                ? 'bg-purple-100 text-purple-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {article.source === 'openevidence' ? 'OpenEvidence' : 'PubMed'}
            </span>
          </div>

          {article.abstract && (
            <p className="text-xs text-gray-600 mt-2 line-clamp-3 leading-relaxed">
              {article.abstract}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
