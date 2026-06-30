'use client';

import { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, X, CheckCircle } from 'lucide-react';
import { useToast } from './ToastProvider';
import { cn } from '@/lib/utils';

interface ImportResult {
  imported: number;
  skipped: number;
  message: string;
}

export function ImportButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const { showToast } = useToast();

  async function handleFile(file: File) {
    if (!file) return;
    setUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/sync', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Erro no upload');

      setResult(data);
      showToast(data.message, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  return (
    <div className="p-4 border-t border-gray-100 space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={handleInputChange}
      />

      {/* Drop zone / button */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          'w-full border-2 border-dashed rounded-lg p-3 text-center cursor-pointer transition-colors',
          dragOver
            ? 'border-primary-400 bg-primary-50'
            : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50',
          uploading && 'opacity-60 cursor-not-allowed'
        )}
      >
        {uploading ? (
          <div className="flex items-center justify-center gap-2 text-primary-600">
            <Upload className="w-4 h-4 animate-bounce" />
            <span className="text-xs font-medium">Importando...</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-gray-500">
            <FileSpreadsheet className="w-4 h-4 text-primary-500" />
            <span className="text-xs font-medium">Importar planilha</span>
          </div>
        )}
        <p className="text-xs text-gray-400 mt-0.5">.xlsx · .xls · .csv</p>
      </div>

      {/* Result badge */}
      {result && (
        <div className="flex items-start gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-green-800 font-medium">{result.imported} importado(s)</p>
            {result.skipped > 0 && (
              <p className="text-xs text-green-600">{result.skipped} ignorado(s)</p>
            )}
          </div>
          <button onClick={() => setResult(null)} className="text-green-400 hover:text-green-600">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
