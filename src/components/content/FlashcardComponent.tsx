'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Flashcard {
  pergunta: string;
  resposta: string;
}

function parseFlashcards(body: string): Flashcard[] {
  try {
    const jsonMatch = body.match(/\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {}
  return [];
}

export function FlashcardComponent({ body }: { body: string }) {
  const cards = parseFlashcards(body);
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <pre className="text-sm text-gray-600 whitespace-pre-wrap font-sans bg-gray-50 p-4 rounded-lg">
        {body}
      </pre>
    );
  }

  const card = cards[current];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">
          Card {current + 1} de {cards.length}
        </span>
        <span className="text-xs text-gray-400">Clique no card para virar</span>
      </div>

      {/* Card */}
      <div
        className={cn('flashcard-container cursor-pointer select-none', flipped && 'flashcard-flipped')}
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px', minHeight: '200px' }}
      >
        <div className="flashcard-inner relative" style={{ minHeight: '200px' }}>
          {/* Front */}
          <div className="flashcard-front absolute inset-0 card p-6 flex flex-col items-center justify-center text-center border-2 border-primary-100">
            <div className="text-xs font-medium text-primary-500 uppercase tracking-wider mb-3">Pergunta</div>
            <p className="text-lg font-medium text-gray-900">{card.pergunta}</p>
            <div className="mt-4 text-xs text-gray-400 flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Clique para ver a resposta
            </div>
          </div>

          {/* Back */}
          <div className="flashcard-back absolute inset-0 card p-6 flex flex-col items-center justify-center text-center border-2 border-green-100 bg-green-50">
            <div className="text-xs font-medium text-green-600 uppercase tracking-wider mb-3">Resposta</div>
            <p className="text-gray-800">{card.resposta}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => { setCurrent(Math.max(0, current - 1)); setFlipped(false); }}
          disabled={current === 0}
          className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          Anterior
        </button>

        <div className="flex gap-1">
          {cards.map((_, i) => (
            <button
              key={i}
              onClick={() => { setCurrent(i); setFlipped(false); }}
              className={cn(
                'w-2 h-2 rounded-full transition-colors',
                i === current ? 'bg-primary-600' : 'bg-gray-200'
              )}
            />
          ))}
        </div>

        <button
          onClick={() => { setCurrent(Math.min(cards.length - 1, current + 1)); setFlipped(false); }}
          disabled={current === cards.length - 1}
          className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Próximo
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
