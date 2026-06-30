import OpenAI from 'openai';

let _openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _openai;
}

const MODEL = 'gpt-4o';

export async function generateContent(
  type: string,
  condition: string,
  history: string,
  treatment: string,
  improvement: string
): Promise<string> {
  const prompts: Record<string, string> = {
    summary: `Você é um médico experiente. Gere um resumo clínico objetivo em markdown sobre o seguinte caso:\nCondição: ${condition}\nHistória: ${history}\nConduta: ${treatment}\nMelhoria: ${improvement}`,

    flowchart: `Gere um fluxograma clínico em sintaxe Mermaid (flowchart TD) para manejo da condição: ${condition}. Baseado em: ${history}. Retorne APENAS o código Mermaid, sem explicações.`,

    flashcards: `Crie 8 flashcards clínicos sobre "${condition}" em formato JSON puro (sem markdown, sem explicações):\n[{"pergunta":"...","resposta":"..."}]\nBaseado no caso: ${history}`,

    mindmap: `Crie um mapa mental em markdown hierárquico (usando ## e bullets) sobre "${condition}" para consulta clínica. Inclua: fisiopatologia, diagnóstico, tratamento, seguimento.`,

    social: `Crie um post educativo para médicos no Instagram sobre "${condition}". Tom profissional mas acessível. Máximo 300 palavras. Inclua hashtags médicas relevantes ao final.`,
  };

  const prompt = prompts[type];
  if (!prompt) throw new Error(`Tipo desconhecido: ${type}`);

  const response = await getOpenAI().chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 1500,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content ?? '';
}
