# Meddle 開発環境 Dockerfile
# Vite dev server for React + TypeScript

FROM node:18-bookworm

WORKDIR /app

# 基本的な開発ツールをインストール
RUN apt-get update && apt-get install -y \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# エントリポイントスクリプトをコピー
COPY docker/entrypoint.sh /app/docker/entrypoint.sh
RUN chmod +x /app/docker/entrypoint.sh

# Vite dev serverのポート
EXPOSE 5173

# エントリポイントスクリプトを実行
CMD ["/app/docker/entrypoint.sh"]

LABEL maintainer="Meddle Development Team"
LABEL description="Meddle Development Container (Vite + React + TypeScript)"
LABEL version="0.1.0"
