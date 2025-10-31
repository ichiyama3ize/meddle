# meddle

AI Editor for creation

## 開発環境セットアップ

### 前提条件

- Docker と Docker Compose がインストール済み

### Docker起動

```bash
# docker-compose.ymlのあるディレクトリに移動
cd docker

# コンテナをビルドして起動
docker-compose up --build

# バックグラウンドで起動する場合
docker-compose up -d --build
```

### 開発サーバーアクセス

Vite開発サーバー: http://localhost:5173

### コンテナ操作

```bash
# ログ確認
docker-compose logs -f

# コンテナ停止
docker-compose down

# コンテナ再起動
docker-compose restart

# コンテナ内でコマンド実行
docker-compose exec meddle npm run lint
docker-compose exec meddle npm run test
```

## プロジェクト構成

```
meddle/
├── config/              # 設定ファイル
│   ├── eslint.config.cjs
│   ├── prettier.config.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── docker/              # Docker関連
│   ├── Dockerfile
│   └── docker-compose.yml
├── src/                 # ソースコード
├── public/              # 静的ファイル
└── .env                 # 環境変数設定
```

## 技術スタック

- **フレームワーク**: Electron
- **UI**: React + TypeScript
- **ビルドツール**: Vite
- **開発環境**: Docker
