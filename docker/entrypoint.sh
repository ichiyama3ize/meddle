#!/bin/bash
set -e

# ログ出力関数
log_info() {
    echo "[INFO] $1"
}

log_error() {
    echo "[ERROR] $1" >&2
}

log_success() {
    echo "[SUCCESS] $1"
}

# package.json存在確認
if [ ! -f package.json ]; then
    log_error "package.json not found in /app"
    log_error "Please ensure package.json is correctly mounted"
    exit 1
fi

log_info "package.json found"

# node_modules確認
if [ ! -d node_modules ] || [ -z "$(ls -A node_modules 2>/dev/null)" ]; then
    log_info "node_modules not found or empty"
    log_info "Installing dependencies..."

    if npm install; then
        log_success "Dependencies installed successfully"
    else
        log_error "npm install failed"
        exit 1
    fi
else
    log_info "node_modules already exists"
fi

# 開発サーバー起動
log_info "Starting Vite development server..."
log_info "Environment: NODE_ENV=${NODE_ENV:-development}"
log_info "Host: ${VITE_HOST:-0.0.0.0}"
log_info "Port: ${VITE_PORT:-5173}"

exec npm run dev
