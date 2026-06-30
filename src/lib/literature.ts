import { prisma } from './prisma';

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

export interface Article {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  year: number;
  doi?: string;
  abstract: string;
  url: string;
  source: 'openevidence' | 'pubmed';
}

// ── OpenEvidence ────────────────────────────────────────────────────────────

async function fetchOpenEvidence(condition: string): Promise<Article[]> {
  const apiKey = process.env.OPENEVIDENCE_API_KEY;
  const baseUrl = process.env.OPENEVIDENCE_BASE_URL || 'https://api.openevidence.com/v1';

  const response = await fetch(`${baseUrl}/search`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: condition, max_results: 10 }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) throw new Error(`OpenEvidence HTTP ${response.status}`);

  const data = await response.json();
  const items = data.results || data.articles || data.data || [];

  return items.map((item: Record<string, unknown>, idx: number) => ({
    id: String(item.id || item.pmid || idx),
    title: String(item.title || ''),
    authors: Array.isArray(item.authors) ? item.authors.map(String) : [],
    journal: String(item.journal || item.source || ''),
    year: Number(item.year || item.publication_year || new Date().getFullYear()),
    doi: item.doi ? String(item.doi) : undefined,
    abstract: String(item.abstract || item.summary || ''),
    url: String(item.url || item.link || (item.doi ? `https://doi.org/${item.doi}` : '')),
    source: 'openevidence' as const,
  }));
}

// ── PubMed ──────────────────────────────────────────────────────────────────

async function fetchPubMed(condition: string): Promise<Article[]> {
  const apiKey = process.env.PUBMED_API_KEY;
  const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
  const keyParam = apiKey ? `&api_key=${apiKey}` : '';

  // Passo 1: buscar IDs
  const searchUrl = `${base}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(condition)}&sort=relevance&retmax=10&usehistory=y&retmode=json${keyParam}`;
  const searchRes = await fetch(searchUrl, { signal: AbortSignal.timeout(15000) });
  if (!searchRes.ok) throw new Error(`PubMed esearch HTTP ${searchRes.status}`);

  const searchData = await searchRes.json();
  const { webenv, query_key, idlist } = searchData.esearchresult;

  if (!idlist?.length) return [];

  // Passo 2: buscar detalhes com eSummary (JSON)
  const summaryUrl = `${base}/esummary.fcgi?db=pubmed&query_key=${query_key}&WebEnv=${webenv}&retmode=json${keyParam}`;
  const summaryRes = await fetch(summaryUrl, { signal: AbortSignal.timeout(15000) });
  if (!summaryRes.ok) throw new Error(`PubMed esummary HTTP ${summaryRes.status}`);

  const summaryData = await summaryRes.json();
  const uids: string[] = summaryData.result?.uids || idlist;

  // Passo 3: buscar abstracts com efetch
  const ids = uids.slice(0, 10).join(',');
  const fetchUrl = `${base}/efetch.fcgi?db=pubmed&id=${ids}&rettype=abstract&retmode=xml${keyParam}`;
  const fetchRes = await fetch(fetchUrl, { signal: AbortSignal.timeout(15000) });
  const xml = await fetchRes.text();

  return parsePubMedXML(xml, uids);
}

function parsePubMedXML(xml: string, ids: string[]): Article[] {
  const articles: Article[] = [];

  const articleBlocks = xml.split('<PubmedArticle>').slice(1);

  for (let i = 0; i < articleBlocks.length; i++) {
    const block = articleBlocks[i];

    const title = extractTag(block, 'ArticleTitle') || 'Título não disponível';
    const abstract = extractTag(block, 'AbstractText') || '';
    const journal = extractTag(block, 'Title') || extractTag(block, 'ISOAbbreviation') || '';
    const pmid = extractTag(block, 'PMID') || ids[i] || String(i);

    const year = parseInt(
      extractTag(block, 'PubDate')?.match(/\d{4}/)?.[0] || String(new Date().getFullYear())
    );

    // Autores
    const authorRegex = /<LastName>(.*?)<\/LastName>[\s\S]*?<ForeName>(.*?)<\/ForeName>/g;
    const authorMatches: Array<RegExpExecArray> = [];
    let authorMatch: RegExpExecArray | null;
    while ((authorMatch = authorRegex.exec(block)) !== null) {
      authorMatches.push(authorMatch);
    }
    const authors = authorMatches
      .slice(0, 6)
      .map(m => `${m[1]} ${m[2]}`.trim());

    // DOI
    const doiMatch = block.match(/<ArticleId IdType="doi">(.*?)<\/ArticleId>/);
    const doi = doiMatch ? doiMatch[1] : undefined;

    articles.push({
      id: pmid,
      title,
      authors,
      journal,
      year,
      doi,
      abstract,
      url: doi ? `https://doi.org/${doi}` : `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      source: 'pubmed',
    });
  }

  return articles;
}

function extractTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>(.*?)<\/${tag}>`, 's'));
  return match ? match[1].replace(/<[^>]+>/g, '').trim() : '';
}

// ── Cache + Seleção de fonte ─────────────────────────────────────────────────

export async function getLiterature(condition: string, forceRefresh = false): Promise<{
  articles: Article[];
  source: 'openevidence' | 'pubmed';
  fromCache: boolean;
}> {
  const normalizedCondition = condition.trim().toLowerCase();

  if (!forceRefresh) {
    const cached = await prisma.literatureCache.findUnique({
      where: { condition: normalizedCondition },
    });

    if (cached) {
      const age = Date.now() - cached.fetchedAt.getTime();
      if (age < CACHE_TTL_MS) {
        return {
          articles: JSON.parse(cached.results),
          source: cached.source as 'openevidence' | 'pubmed',
          fromCache: true,
        };
      }
    }
  }

  let articles: Article[] = [];
  let source: 'openevidence' | 'pubmed' = 'pubmed';

  if (process.env.OPENEVIDENCE_API_KEY) {
    try {
      articles = await fetchOpenEvidence(condition);
      source = 'openevidence';
    } catch (err) {
      console.warn('OpenEvidence falhou, usando PubMed como fallback:', (err as Error).message);
    }
  }

  if (articles.length === 0) {
    articles = await fetchPubMed(condition);
    source = 'pubmed';
  }

  await prisma.literatureCache.upsert({
    where: { condition: normalizedCondition },
    create: {
      condition: normalizedCondition,
      results: JSON.stringify(articles),
      source,
    },
    update: {
      results: JSON.stringify(articles),
      source,
      fetchedAt: new Date(),
    },
  });

  return { articles, source, fromCache: false };
}
