'use client';

import { useEffect, useRef, useState } from 'react';

interface MermaidChartProps {
  chart: string;
}

function extractMermaidCode(body: string): string {
  const match = body.match(/```mermaid\n([\s\S]*?)```/);
  return match ? match[1].trim() : body.trim();
}

export function MermaidChart({ chart }: MermaidChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(false);

  const mermaidCode = extractMermaidCode(chart);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          themeVariables: {
            primaryColor: '#dbeafe',
            primaryTextColor: '#1e3a8a',
            primaryBorderColor: '#2563EB',
            lineColor: '#6b7280',
            secondaryColor: '#f8fafc',
            tertiaryColor: '#f3f4f6',
            fontSize: '14px',
          },
          flowchart: { curve: 'basis' },
        });

        const id = `mermaid-${Math.random().toString(36).slice(2)}`;
        const { svg } = await mermaid.render(id, mermaidCode);

        if (!cancelled && ref.current) {
          ref.current.innerHTML = svg;
          setRendered(true);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      }
    }

    render();
    return () => { cancelled = true; };
  }, [mermaidCode]);

  if (error) {
    return (
      <div className="space-y-3">
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">
          Erro ao renderizar fluxograma: {error}
        </div>
        <pre className="text-xs bg-gray-50 p-4 rounded-lg overflow-x-auto text-gray-600 font-mono">
          {mermaidCode}
        </pre>
      </div>
    );
  }

  return (
    <div className="relative">
      {!rendered && (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      )}
      <div
        ref={ref}
        className="mermaid-container overflow-x-auto"
        style={{ display: rendered ? 'block' : 'none' }}
      />
    </div>
  );
}
