#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()  { echo -e "${CYAN}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*"; }

echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  Pet Exchange Platform Setup${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# --------------------------------------------------
# 1. Check prerequisites
# --------------------------------------------------
info "Checking prerequisites..."

command -v node >/dev/null 2>&1 || { error "Node.js is required but not installed."; exit 1; }
command -v npm  >/dev/null 2>&1 || { error "npm is required but not installed."; exit 1; }

NODE_MAJOR=$(node -e "console.log(process.versions.node.split('.')[0])")
if [ "$NODE_MAJOR" -lt 18 ]; then
  error "Node.js 18+ required (found v$(node -v)). Please upgrade."
  exit 1
fi
ok "Node.js $(node -v) detected"

# --------------------------------------------------
# 2. Docker check (optional)
# --------------------------------------------------
USE_DOCKER=false
if command -v docker >/dev/null 2>&1; then
  if docker info >/dev/null 2>&1; then
    USE_DOCKER=true
  fi
fi

if [ "$USE_DOCKER" = true ]; then
  info "Docker is available"
else
  warn "Docker not found — ensure MongoDB is running locally on port 27017"
fi

# --------------------------------------------------
# 3. Environment files
# --------------------------------------------------
echo ""
info "Setting up environment files..."

if [ ! -f server/.env ]; then
  cp .env.example server/.env
  ok "Created server/.env from .env.example"
else
  ok "server/.env already exists, skipping"
fi

if [ ! -f client/.env ]; then
  cp client/.env.example client/.env
  ok "Created client/.env from client/.env.example"
else
  ok "client/.env already exists, skipping"
fi

# --------------------------------------------------
# 4. Install dependencies
# --------------------------------------------------
echo ""
info "Installing dependencies (this may take a while)..."
npm run install:all
ok "Dependencies installed"

# --------------------------------------------------
# 5. Start MongoDB via Docker (optional)
# --------------------------------------------------
if [ "$USE_DOCKER" = true ]; then
  MONGO_RUNNING=$(docker ps --filter "name=petexchange-mongo" --format "{{.Names}}" 2>/dev/null || true)
  if [ "$MONGO_RUNNING" != "petexchange-mongo" ]; then
    echo ""
    info "Starting MongoDB container..."
    docker compose up -d
    ok "MongoDB container started"
    info "Waiting for MongoDB to be ready..."
    sleep 3
  else
    ok "MongoDB container already running"
  fi
fi

# --------------------------------------------------
# 6. Seed database
# --------------------------------------------------
echo ""
read -r -p "$(echo -e "${YELLOW}?${NC} Seed database with sample data? (y/N): ")" seed_confirm
if [[ "$seed_confirm" =~ ^[Yy]$ ]]; then
  info "Seeding database..."
  npm run seed
  ok "Database seeded"
fi

# --------------------------------------------------
# 7. Print summary
# --------------------------------------------------
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "  Start the dev servers:"
echo -e "    ${CYAN}npm run dev${NC}"
echo ""
echo -e "  URLs:"
echo -e "    Backend API:  ${CYAN}http://localhost:5002${NC}"
echo -e "    Frontend:     ${CYAN}http://localhost:5173${NC}"
echo ""
echo -e "  Seed Credentials:"
echo -e "    Admin: admin@petexchange.com / Admin@123"
echo -e "    Owner: ravi@petexchange.com  / User@123"
echo -e "    Owner: priya@petexchange.com / User@123"
echo ""
