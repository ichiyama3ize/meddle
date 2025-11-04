# Electron + Node.js開発環境
FROM node:20-bullseye

# 作業ディレクトリ
WORKDIR /app

# システムパッケージ更新とElectron依存関係インストール
RUN apt-get update && apt-get install -y \
    # X11とxvfb（ヘッドレステスト用）
    xvfb \
    x11vnc \
    x11-xkb-utils \
    xfonts-100dpi \
    xfonts-75dpi \
    xfonts-scalable \
    xfonts-cyrillic \
    # Electronの依存関係
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpangocairo-1.0-0 \
    libgtk-3-0 \
    # 日本語フォント
    fonts-noto-cjk \
    fonts-noto-cjk-extra \
    # 開発ツール
    git \
    curl \
    && rm -rf /var/lib/apt/lists/*

# xdpyinfoをインストール（X server待機用）
RUN apt-get update && apt-get install -y x11-utils && rm -rf /var/lib/apt/lists/*

# xvfb起動スクリプトを作成
RUN printf '#!/bin/bash\n\
    set -e\n\
    echo "Starting Xvfb..."\n\
    Xvfb :99 -screen 0 1024x768x24 -ac +extension GLX +render -noreset > /var/log/xvfb.log 2>&1 &\n\
    XVFB_PID=$!\n\
    export DISPLAY=:99\n\
    echo "Waiting for X server to be ready..."\n\
    for i in {1..30}; do\n\
    if xdpyinfo -display :99 >/dev/null 2>&1; then\n\
    echo "X server is ready"\n\
    break\n\
    fi\n\
    if [ $i -eq 30 ]; then\n\
    echo "X server failed to start"\n\
    cat /var/log/xvfb.log\n\
    exit 1\n\
    fi\n\
    echo "Waiting for X server... ($i/30)"\n\
    sleep 0.5\n\
    done\n\
    echo "Starting application with DISPLAY=$DISPLAY"\n\
    exec "$@"\n' > /usr/local/bin/xvfb-run.sh && chmod +x /usr/local/bin/xvfb-run.sh

# package.jsonとpackage-lock.json（存在する場合）をコピー
COPY package*.json ./

# 依存関係インストール（開発依存も含む）
# package-lock.jsonが同期していない場合があるため、npm installを使用
RUN npm install

# ソースコード全体をコピー
COPY . .

# Electronのサンドボックス無効化（Docker環境用）
ENV ELECTRON_DISABLE_SANDBOX=1

# ポート公開（Vite開発サーバー、Electronデバッグ）
EXPOSE 5173 9229

# デフォルトコマンド（docker-compose.ymlで上書き可能）
CMD ["xvfb-run.sh", "npm", "run", "dev"]
