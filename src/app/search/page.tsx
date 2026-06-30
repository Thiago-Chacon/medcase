import { Suspense } from 'react';
import { SearchClient } from './SearchClient';
import { Search } from 'lucide-react';

export default function SearchPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Buscar Casos</h1>
        <p className="text-gray-500 mt-1">Pesquise por condição clínica ou descrição</p>
      </div>
      <Suspense fallback={
        <div className="flex items-center gap-3 text-gray-400">
          <Search className="w-4 h-4 animate-pulse" />
          <span className="text-sm">Carregando...</span>
        </div>
      }>
        <SearchClient />
      </Suspense>
    </div>
  );
}
