#!/bin/bash
set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[MedCase]${NC} $1"; }
warn() { echo -e "${YELLOW}[AVISO]${NC} $1"; }
error() { echo -e "${RED}[ERRO]${NC} $1"; exit 1; }

log "Iniciando setup do MedCase..."

# 1. Node.js 20 via nvm
if ! command -v node &> /dev/null || [[ $(node -v | cut -d. -f1 | tr -d 'v') -lt 20 ]]; then
  log "Instalando Node.js 20 LTS via nvm..."
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  nvm install 20
  nvm use 20
  nvm alias default 20
else
  log "Node.js já instalado: $(node -v)"
fi

# Garantir nvm no PATH para o restante do script
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# 2. PM2
if ! command -v pm2 &> /dev/null; then
  log "Instalando PM2 globalmente..."
  npm install -g pm2
else
  log "PM2 já instalado: $(pm2 -v)"
fi

# 3. Dependências do projeto
log "Instalando dependências do projeto..."
npm install --production=false

# 4. Configurar .env.local
if [ ! -f ".env.local" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env.local
    warn "Arquivo .env.local criado a partir do .env.example"
    warn "IMPORTANTE: Edite o .env.local com suas credenciais antes de continuar!"
    warn "Use: nano .env.local"
    echo ""
    read -p "Pressione ENTER após configurar o .env.local para continuar..."
  else
    error ".env.example não encontrado!"
  fi
else
  log ".env.local já existe, pulando criação."
fi

# Carregar variáveis de ambiente
set -a
source .env.local
set +a

# 5. Prisma
log "Gerando cliente Prisma..."
npx prisma generate

log "Executando migrations do banco..."
npx prisma migrate deploy

# 6. Criar diretório de logs para PM2
mkdir -p logs

# 7. Build do Next.js
log "Fazendo build do Next.js (pode demorar alguns minutos)..."
npm run build

# 8. Iniciar com PM2
log "Iniciando aplicação com PM2..."
if pm2 describe medcase &> /dev/null; then
  pm2 restart medcase
else
  pm2 start ecosystem.config.js
fi

# 9. Salvar configuração e habilitar startup
log "Salvando configuração do PM2..."
pm2 save

log "Configurando PM2 para iniciar com o sistema..."
pm2 startup | tail -1 | bash 2>/dev/null || warn "Execute manualmente o comando 'pm2 startup' como root para habilitar o autostart"

echo ""
log "=========================================="
log "  MedCase instalado com sucesso!"
log "=========================================="
log "  URL: http://$(curl -s ifconfig.me 2>/dev/null || echo 'SEU_IP'):3000"
log "  Status: pm2 status"
log "  Logs: pm2 logs medcase"
log "  Parar: pm2 stop medcase"
log "  Reiniciar: pm2 restart medcase"
log "=========================================="
