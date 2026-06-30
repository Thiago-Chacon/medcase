# MedCase — Sistema de Conhecimento Médico

Sistema web para gestão e aprendizado a partir de casos clínicos, com geração de conteúdo por IA (Claude) e consulta de literatura científica (OpenEvidence / PubMed).

---

## Pré-requisitos

- Node.js 20 LTS (ou superior)
- npm 10+
- Git
- Acesso SSH a um VPS Linux (Ubuntu 22.04 recomendado)
- Conta Google Cloud (para Google Sheets)
- Chave da API Anthropic (para geração de conteúdo)

---

## 1. Clone e instalação local

```bash
git clone https://github.com/seu-usuario/medcase.git
cd medcase
npm install
cp .env.example .env.local
# Edite .env.local com suas credenciais
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Acesse: http://localhost:3000

---

## 2. Como configurar o Google Sheets

### 2.1 Criar Service Account no Google Cloud

1. Acesse [console.cloud.google.com](https://console.cloud.google.com)
2. Crie um projeto (ou selecione um existente)
3. Vá em **APIs & Services → Enable APIs** → habilite **Google Sheets API**
4. Vá em **APIs & Services → Credentials → Create Credentials → Service Account**
5. Preencha o nome (ex: `medcase-sync`) e clique em **Create**
6. Na tela seguinte, pule as permissões e clique em **Done**
7. Clique na Service Account criada → aba **Keys** → **Add Key → Create new key → JSON**
8. Baixe o arquivo JSON — ele contém `client_email` e `private_key`

### 2.2 Compartilhar a planilha

1. Abra sua planilha no Google Sheets
2. Clique em **Compartilhar**
3. Adicione o email da Service Account (`...@...iam.gserviceaccount.com`) como **Leitor**

### 2.3 Formato da planilha

Linha 1: cabeçalhos (ignorados). A partir da linha 2:

| A — Data | B — Condição | C — História | D — O que foi feito | E — Como melhorar |
|----------|--------------|--------------|---------------------|-------------------|
| 15/06/2024 | Diabetes mellitus tipo 2 | Paciente 58a... | Ajuste de metformina... | Reforçar orientação... |

### 2.4 Preencher .env.local

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=medcase-sync@projeto.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\nMIIEo...\n-----END RSA PRIVATE KEY-----\n"
GOOGLE_SPREADSHEET_ID=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms
```

> **Dica:** O `GOOGLE_SPREADSHEET_ID` está na URL da planilha:  
> `docs.google.com/spreadsheets/d/**SPREADSHEET_ID**/edit`

> **Dica:** Cole a `private_key` do JSON exatamente como está, com `\n` no lugar das quebras de linha.

---

## 3. Como solicitar a API do OpenEvidence

1. Acesse [openevidence.com](https://www.openevidence.com) e crie uma conta
2. Navegue até a seção de API ou acesse a documentação em [openevidence.com/api](https://www.openevidence.com/api)
3. Solicite acesso à API (pode exigir aprovação)
4. Após aprovação, gere uma API key no painel
5. Adicione ao `.env.local`:

```env
OPENEVIDENCE_API_KEY=oe_...
OPENEVIDENCE_BASE_URL=https://api.openevidence.com/v1
```

> **Fallback automático:** Se a chave não estiver configurada ou a API falhar, o sistema usa PubMed automaticamente.

---

## 4. Como configurar o PubMed API key (opcional)

A API do PubMed é **gratuita e não requer chave**. A chave apenas aumenta o rate limit de 3 para 10 requisições/segundo.

1. Crie uma conta em [ncbi.nlm.nih.gov](https://www.ncbi.nlm.nih.gov)
2. Vá em **Account Settings → API Key Management → Create an API Key**
3. Adicione ao `.env.local`:

```env
PUBMED_API_KEY=sua_chave_aqui
```

---

## 5. Preencher o .env.local completo

```env
# IA - Geração de conteúdo
ANTHROPIC_API_KEY=sk-ant-...

# Google Sheets
GOOGLE_SERVICE_ACCOUNT_EMAIL=medcase@projeto.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----\n"
GOOGLE_SPREADSHEET_ID=seu_spreadsheet_id

# OpenEvidence (opcional, usa PubMed como fallback)
OPENEVIDENCE_API_KEY=oe_...
OPENEVIDENCE_BASE_URL=https://api.openevidence.com/v1

# PubMed (opcional, aumenta rate limit)
PUBMED_API_KEY=

# Banco de dados
DATABASE_URL="file:./prisma/dev.db"

# URL pública (substitua pelo IP/domínio do VPS)
NEXT_PUBLIC_APP_URL=http://SEU_IP_VPS:3000
```

---

## 6. Deploy no VPS via SSH

### 6.1 Enviar o projeto para o VPS

```bash
# No seu computador local:
scp -r ./medcase usuario@IP_DO_VPS:/home/usuario/medcase

# Ou via Git:
git push origin main
ssh usuario@IP_DO_VPS
git clone https://github.com/seu-usuario/medcase.git
cd medcase
```

### 6.2 Executar o setup.sh

```bash
ssh usuario@IP_DO_VPS
cd medcase
chmod +x setup.sh
./setup.sh
```

O script irá:
1. Instalar Node.js 20 via nvm (se necessário)
2. Instalar PM2 globalmente
3. Instalar dependências (`npm install`)
4. Criar `.env.local` a partir do `.env.example` (você preenche na hora)
5. Gerar o banco Prisma e rodar migrations
6. Fazer o build do Next.js
7. Iniciar com PM2 e salvar configuração de autostart

---

## 7. Verificar que está rodando

```bash
# Status do processo PM2
pm2 status

# Logs em tempo real
pm2 logs medcase

# Testar a aplicação localmente no VPS
curl http://localhost:3000

# Ver IP público
curl ifconfig.me
```

---

## 8. Configurar Nginx como proxy reverso (recomendado)

```bash
sudo apt install nginx -y
sudo cp nginx.conf /etc/nginx/sites-available/medcase
sudo ln -s /etc/nginx/sites-available/medcase /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Edite `/etc/nginx/sites-available/medcase` e substitua `SEU_DOMINIO_OU_IP` pelo seu IP ou domínio.

### HTTPS com Let's Encrypt (domínio próprio)

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d seudominio.com
```

---

## 9. Atualizar o app no futuro

```bash
ssh usuario@IP_DO_VPS
cd medcase
git pull origin main
npm install
npx prisma migrate deploy
npm run build
pm2 restart medcase
```

---

## Estrutura do projeto

```
medcase/
├── prisma/
│   └── schema.prisma          # Schema do banco SQLite
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── page.tsx           # Dashboard
│   │   ├── cases/             # Lista e detalhes de casos
│   │   ├── search/            # Busca por condição
│   │   └── api/               # API routes (sync, casos, IA, literatura)
│   ├── components/            # Componentes React
│   │   ├── layout/            # Sidebar
│   │   ├── cases/             # Tabs de conteúdo
│   │   ├── content/           # Flashcards, Mermaid, Markdown
│   │   ├── literature/        # Cards de artigos
│   │   └── ui/                # Toast, Skeleton
│   └── lib/                   # Lógica de negócio
│       ├── prisma.ts           # Cliente do banco
│       ├── sheets.ts           # Google Sheets API
│       ├── literature.ts       # OpenEvidence + PubMed
│       ├── claude.ts           # Geração de conteúdo IA
│       └── utils.ts            # Utilitários
├── setup.sh                   # Script de instalação no VPS
├── ecosystem.config.js        # Configuração PM2
├── nginx.conf                 # Configuração Nginx (exemplo)
└── .env.example               # Template de variáveis de ambiente
```

---

## Funcionalidades

| Feature | Descrição |
|---------|-----------|
| **Sincronização** | Importa casos do Google Sheets para SQLite local |
| **Dashboard** | Estatísticas, top condições, últimos atendimentos |
| **Busca** | Pesquisa por condição, história, tratamento |
| **IA — Resumo** | Resumo clínico educacional em markdown |
| **IA — Fluxograma** | Fluxograma clínico em Mermaid.js |
| **IA — Flashcards** | 8 flashcards interativos com flip |
| **IA — Mapa Mental** | Hierarquia visual em markdown |
| **IA — Redes Sociais** | Posts para Instagram e LinkedIn |
| **Literatura** | Artigos reais do PubMed / OpenEvidence (cache 7 dias) |

---

## Suporte

- Logs da aplicação: `pm2 logs medcase`
- Reiniciar: `pm2 restart medcase`
- Parar: `pm2 stop medcase`
- Monitorar: `pm2 monit`
