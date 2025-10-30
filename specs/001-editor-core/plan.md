# Implementation Plan: エディタコア機能

**Branch**: `001-editor-core` | **Date**: 2025-10-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-editor-core/spec.md`

## Summary

エディタコア機能は、日本語クリエイティブライティングに特化したテキストエディタの基盤を提供します。主要な要件は以下の通り：

- 日本語IME対応のテキスト入力・編集（カーソル管理、選択、コピー&ペースト）
- ローカルファイルシステムへの保存・読み込み（.meddle形式、整合性保証）
- 自動保存（2秒debounce）によるデータ損失防止
- 縦書き・横書き切り替え機能
- 青空文庫形式のルビ記法サポート
- メタデータ管理（タイトル、著者、日時、文字数）

技術アプローチ：

- フロントエンド（React + TypeScript）でUI・エディタロジック
- バックエンド（Rust + Tauri）でファイルI/O・整合性チェック
- IPC経由でフロント↔バック通信
- トランザクション型ファイル保存でデータ完全性保証

## Technical Context

**Language/Version**:

- Frontend: TypeScript 5.3+ (React 18.2+)
- Backend: Rust 1.75+ (Tauri 1.x)

**Primary Dependencies**:

- Frontend: React, React-DOM, @tauri-apps/api, DOMPurify（XSS対策）
- Backend: Tauri, serde, serde_json, tokio, regex, sha2, chrono, tempfile

**Storage**: ローカルファイルシステム（.meddleディレクトリ形式）

- content.txt: 青空文庫形式のプレーンテキスト
- metadata.json: JSON形式のメタデータ（ISO8601日時、SHA256ハッシュ）

**Testing**:

- Frontend: Vitest (unit), React Testing Library (component)
- Backend: cargo test (unit), 統合テスト（実ファイルシステム）
- E2E: Tauri統合テスト

**Target Platform**: Windows 10+, macOS 12+, Linux (Ubuntu 20.04+)

**Project Type**: Web application (Tauri desktop app with React frontend)

**Containerization**: Docker with docker-compose.yml for development environment

**Performance Goals**:

- 新規ドキュメント作成: 2秒以内
- ファイル読み込み（1MBまで）: 2秒以内
- ファイル保存: 1秒以内
- 縦書き切り替え: 500ms以内
- UI応答: 100ms以内（タイピングラグなし）
- 自動保存debounce: 2秒

**Constraints**:

- オフライン動作必須（ネットワーク不要）
- ローカルファイルシステムのみ使用
- ファイル形式は人間が読める形式（ベンダーロックインなし）
- 日本語IME完全対応（Windows/macOS/Linux）
- メモリ使用量: 通常時100MB以下

**Scale/Scope**:

- 対象ファイルサイズ: 1MBまで（Phase 1）
- 同時編集ファイル数: 1（Phase 1ではシングルファイル）
- 想定ユーザー数: 個人ユーザー（マルチユーザー非対応）

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### ✅ I. Data Integrity First

- SHA256ハッシュによる整合性検証（FR-007）
- トランザクション型保存（FR-013）
- 自動保存によるデータ損失防止（FR-008）
- **合格**: 全要件が満たされている

### ✅ II. Japanese Language Optimization

- 日本語IME完全対応（FR-002）
- 縦書きモードサポート（FR-009）
- 青空文庫形式サポート（FR-010）
- **合格**: 日本語に特化した設計

### ✅ III. Clean Architecture Boundaries

- Frontend（React）とBackend（Rust）の明確な分離
- IPC経由の通信（Tauri commands）
- 各レイヤーの責務が明確
- **合格**: アーキテクチャ境界が明確

### ✅ IV. Type Safety Throughout

- TypeScript（Frontend）とRust（Backend）で型安全性確保
- IPC境界でのバリデーション
- 型定義の一致（Document, Metadata, Decoration）
- **合格**: エンドツーエンドの型安全性

### ✅ V. User Data Sovereignty

- .meddle形式（プレーンテキスト + JSON）
- ローカルファイルシステムに保存
- アプリなしでも読み取り可能
- **合格**: ユーザーデータの主権確保

### ✅ VI-VII. Japanese Development Communication & Developer Experience

- 開発ドキュメント・コミット・コードコメントは日本語
- エラーメッセージは日本語（FR-017）
- **合格**: 日本語開発環境

### ✅ VIII. Test-Driven Development

- 全ユーザーストーリーに受け入れテストが定義済み
- TDD実践を前提とした設計
- **合格**: テスト駆動開発に対応

### ✅ IX. Component Architecture

- コンポーネントの単一責任（Editor, Toolbar, MetadataPanel, StatusBar）
- Hooksで状態管理（useDocument, useEditor）
- Services層でビジネスロジック
- **合格**: クリーンなコンポーネント設計

### ✅ X. State Management Optimization

- Context APIは低頻度状態のみ（ダイアログ、設定）
- ドキュメント状態はuseDocumentフックで管理
- 適切なメモ化とコールバックパターン
- **合格**: 最適化された状態管理

### ✅ XI. Performance-First UI

- 2秒debounce自動保存（FR-008）
- IME最適化（FR-002）
- 100ms UI応答目標（SC-011）
- **合格**: パフォーマンス優先

### ✅ XII. Rust Safety & Performance

- Result型によるエラーハンドリング
- ApiError型による構造化エラー
- メモリ安全性確保
- **合格**: Rust安全性原則に準拠

### ✅ XIII. Service Layer Architecture

- DocumentService, FileService, IntegrityService, MetadataService
- 各サービスの責務が明確
- 依存性注入パターン
- **合格**: サービス層設計に準拠

### ✅ XIV. Transactional File Operations

- 一時ディレクトリ使用
- アトミックなswap操作
- 失敗時の自動ロールバック
- ファイルパーミッション検証
- **合格**: トランザクション処理完備

**総評**: ✅ **全14原則に合格** - Phase 0に進行可能

## Project Structure

### Documentation (this feature)

```text
specs/001-editor-core/
├── spec.md              # ✅ 完了
├── plan.md              # 📝 このファイル
├── research.md          # Phase 0 で生成
├── data-model.md        # Phase 1 で生成
├── quickstart.md        # Phase 1 で生成
├── contracts/           # Phase 1 で生成
│   ├── tauri-commands.md
│   └── type-definitions.md
└── checklists/
    └── requirements.md  # ✅ 完了
```

### Source Code (repository root)

```text
src-tauri/src/          # Rust backend
├── main.rs             # エントリーポイント
├── commands/           # Tauri commands
│   ├── document_commands.rs
│   ├── metadata_commands.rs
│   └── mod.rs
├── models/             # データモデル
│   ├── document.rs
│   ├── metadata.rs
│   ├── error.rs
│   ├── decorations.rs
│   └── mod.rs
├── services/           # ビジネスロジック
│   ├── document_service.rs
│   ├── file_service.rs
│   ├── metadata_service.rs
│   ├── parser_service.rs
│   ├── integrity_service.rs
│   └── mod.rs
├── utils/              # ユーティリティ
│   ├── error_handler.rs
│   ├── serializer.rs
│   ├── hash.rs
│   ├── logger.rs
│   └── mod.rs
├── state.rs            # AppState
└── lib.rs

src/                    # React frontend
├── components/         # UIコンポーネント
│   ├── Editor.tsx
│   ├── Toolbar.tsx
│   ├── MetadataPanel.tsx
│   ├── StatusBar.tsx
│   ├── AssistantPanel.tsx  # 将来用
│   └── Dialog/
│       ├── ErrorDialog.tsx
│       ├── WarningDialog.tsx
│       └── ConfirmDialog.tsx
├── hooks/              # カスタムフック
│   ├── useEditor.ts
│   ├── useDocument.ts
│   ├── useFile.ts
│   └── useMetadata.ts
├── services/           # フロント側サービス
│   ├── tauri_bridge.ts
│   ├── editor_service.ts
│   └── parser_service.ts
├── types/              # 型定義
│   ├── document.ts
│   ├── metadata.ts
│   ├── commands.ts
│   └── errors.ts
├── contexts/           # Reactコンテキスト
│   └── AppContext.tsx
├── styles/             # スタイルシート
│   ├── global.css
│   ├── editor.css
│   ├── vertical_text.css
│   ├── theme.css
│   └── components.css
├── App.tsx
├── main.tsx
└── vite.config.ts

tests/                  # テスト
├── backend/
│   ├── unit/           # Rustユニットテスト
│   └── integration/    # Rust統合テスト
└── frontend/
    ├── unit/           # TSユニットテスト
    └── component/      # コンポーネントテスト
```

**Structure Decision**:
Tauri デスクトップアプリケーション構造を採用。フロントエンドとバックエンドが明確に分離され、各層が独立してテスト可能。既存の `spec/frontend.md` と `spec/backend.md` の設計を踏襲しつつ、Constitution原則に完全準拠。

## Complexity Tracking

**Constitution Check合格につき、複雑性違反なし**

このセクションは不要です。全14原則に合格しており、正当化が必要な複雑性は導入していません。
