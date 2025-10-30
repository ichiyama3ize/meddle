# Quickstart: エディタコア機能

**Created**: 2025-10-30
**Feature**: 001-editor-core
**Purpose**: 開発者が機能を理解し、実装を開始するためのガイド

## 概要

このガイドでは、エディタコア機能の実装を開始するために必要な手順を説明します。TDD（テスト駆動開発）を前提とし、各ユーザーストーリーを独立して実装できるように設計されています。

## 前提条件

### 必要な環境

- **Node.js**: 18.x以上
- **Rust**: 1.75以上
- **Tauri CLI**: 1.x
- **Git**: バージョン管理

### 推奨開発環境

- **VS Code** + 拡張機能:
  - rust-analyzer
  - Tauri
  - ESLint
  - Prettier
- **エディタ設定**: Japanese Language Pack（日本語表示）

## プロジェクトセットアップ

### 1. 依存関係のインストール

#### Frontend（Node.js）

```bash
cd /Users/ich/dev/meddle
npm install
```

**主要な依存関係**:
```json
{
  "dependencies": {
    "@tauri-apps/api": "^1.5.3",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "dompurify": "^3.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

#### Backend（Rust）

```bash
cd src-tauri
cargo build
```

**主要な依存関係** (`Cargo.toml`):
```toml
[dependencies]
tauri = { version = "1.x", features = ["shell-open"] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tokio = { version = "1.0", features = ["full"] }
regex = "1.10"
sha2 = "0.10"
chrono = { version = "0.4", features = ["serde"] }
tempfile = "3.8"
```

### 2. 開発サーバーの起動

```bash
# フロントエンド + バックエンドを同時に起動
npm run tauri dev
```

ブラウザが自動的に開き、エディタのUIが表示されます。

## アーキテクチャ概要

### レイヤー構造

```
┌─────────────────────────────────────┐
│  Frontend (React + TypeScript)      │
│  - Components (UI)                  │
│  - Hooks (State Management)         │
│  - Services (Business Logic)        │
└────────────┬────────────────────────┘
             │ IPC (Tauri Commands)
             ↓
┌─────────────────────────────────────┐
│  Backend (Rust + Tauri)             │
│  - Commands (IPC Handlers)          │
│  - Services (Business Logic)        │
│  - Models (Data Structures)         │
└────────────┬────────────────────────┘
             │ File I/O
             ↓
┌─────────────────────────────────────┐
│  File System                        │
│  - .meddle directories              │
│  - content.txt, metadata.json       │
└─────────────────────────────────────┘
```

### データフロー例: ファイル保存

```
User clicks "Save" (Ctrl+S)
    ↓
Editor.tsx (onSave)
    ↓
useDocument hook (saveDocument)
    ↓
tauri_bridge.ts (saveDocument)
    ↓
IPC: invoke("save_document", { document, path })
    ↓
[Backend]
document_commands.rs (save_document)
    ↓
DocumentService.save_document()
    ↓
- IntegrityService: ハッシュ計算
- FileService: 一時ディレクトリ作成
- FileService: トランザクション書き込み
    ↓
File System: .meddle/content.txt, metadata.json
    ↓
[Frontend]
Success: isDirty = false, lastSavedAt = now
```

## 実装の順序（TDD）

### Phase 1: バックエンドの基礎実装

#### Step 1: データモデルの実装

**ファイル**: `src-tauri/src/models/`

1. **`metadata.rs`**: Metadata構造体

```rust
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Metadata {
    pub title: String,
    pub author: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub version: String,
    pub content_hash: String,
}

impl Metadata {
    pub fn new(title: String, author: String) -> Self {
        let now = Utc::now();
        Self {
            title,
            author,
            created_at: now,
            updated_at: now,
            version: "1.0".to_string(),
            content_hash: String::new(),
        }
    }
}
```

**テスト** (`src-tauri/src/models/metadata.rs`):

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_metadata_new() {
        let metadata = Metadata::new("Test".to_string(), "Author".to_string());
        assert_eq!(metadata.title, "Test");
        assert_eq!(metadata.author, "Author");
        assert_eq!(metadata.version, "1.0");
    }
}
```

実行:
```bash
cd src-tauri
cargo test
```

2. **`document.rs`**: Document構造体

```rust
use crate::models::Metadata;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Document {
    pub metadata: Metadata,
    pub content: String,
    #[serde(skip)]
    pub decorations: Vec<Decoration>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Decoration {
    pub decoration_type: String,
    pub start: usize,
    pub end: usize,
    pub text: String,
}
```

#### Step 2: サービス層の実装（TDD）

**ファイル**: `src-tauri/src/services/integrity_service.rs`

1. **テストを先に書く**:

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_calculate_hash() {
        let service = IntegrityService::new();
        let hash = service.calculate_hash("test").unwrap();

        // 既知の"test"のSHA256
        assert_eq!(
            hash,
            "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
        );
    }
}
```

2. **実装**:

```rust
use sha2::{Sha256, Digest};

pub struct IntegrityService;

impl IntegrityService {
    pub fn new() -> Self {
        Self
    }

    pub fn calculate_hash(&self, content: &str) -> Result<String, String> {
        let mut hasher = Sha256::new();
        hasher.update(content.as_bytes());
        Ok(format!("{:x}", hasher.finalize()))
    }
}
```

3. **テスト実行**:

```bash
cargo test test_calculate_hash
```

### Phase 2: フロントエンドの実装

#### Step 1: 型定義

**ファイル**: `src/types/document.ts`

```typescript
export interface Metadata {
  title: string;
  author: string;
  created_at: string;
  updated_at: string;
  version: string;
  content_hash: string;
}

export interface Decoration {
  decoration_type: "ruby" | "bold" | "italic" | "emphasis";
  start: number;
  end: number;
  text: string;
}

export interface Document {
  metadata: Metadata;
  content: string;
  decorations: Decoration[];
}
```

#### Step 2: Tauri Bridge

**ファイル**: `src/services/tauri_bridge.ts`

```typescript
import { invoke } from "@tauri-apps/api/tauri";
import { Document, Metadata } from "../types/document";
import { ApiError } from "../types/errors";

export class TauriBridge {
  async openDocument(path: string): Promise<Document> {
    try {
      return await invoke<Document>("open_document", { path });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async saveDocument(document: Document, path: string): Promise<void> {
    try {
      await invoke("save_document", { document, path });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): ApiError {
    // エラー処理ロジック
    return {
      code: error.code || "UNKNOWN",
      message: error.message || "不明なエラー",
      detail: error.detail,
    };
  }
}

export const tauriBridge = new TauriBridge();
```

#### Step 3: useDocument Hook

**ファイル**: `src/hooks/useDocument.ts`

```typescript
import { useState, useCallback } from "react";
import { Document, EditorState } from "../types/document";
import { tauriBridge } from "../services/tauri_bridge";
import { AppError } from "../types/errors";

export function useDocument() {
  const [state, setState] = useState<EditorState>({
    document: null,
    isLoading: false,
    isDirty: false,
    lastSavedAt: null,
    cursorPosition: 0,
    selectionStart: 0,
    selectionEnd: 0,
    documentPath: null,
  });

  const [error, setError] = useState<AppError | null>(null);

  const openDocument = useCallback(async (path: string) => {
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      const doc = await tauriBridge.openDocument(path);
      setState((prev) => ({
        ...prev,
        document: doc,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
        documentPath: path,
      }));
      setError(null);
    } catch (err: any) {
      setError(err);
    } finally {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const saveDocument = useCallback(async () => {
    if (!state.document || !state.documentPath) return;

    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      await tauriBridge.saveDocument(state.document, state.documentPath);
      setState((prev) => ({
        ...prev,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
      }));
      setError(null);
    } catch (err: any) {
      setError(err);
    } finally {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [state.document, state.documentPath]);

  const updateContent = useCallback((newContent: string) => {
    setState((prev) => ({
      ...prev,
      document: prev.document
        ? { ...prev.document, content: newContent }
        : null,
      isDirty: true,
    }));
  }, []);

  return {
    state,
    error,
    openDocument,
    saveDocument,
    updateContent,
  };
}
```

#### Step 4: Editor Component

**ファイル**: `src/components/Editor.tsx`

```typescript
import React from "react";
import { Document } from "../types/document";
import "../styles/editor.css";

interface EditorProps {
  document: Document | null;
  isVertical: boolean;
  onChange: (content: string) => void;
  onSave: () => void;
}

export const Editor: React.FC<EditorProps> = ({
  document,
  isVertical,
  onChange,
  onSave,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      onSave();
    }
  };

  if (!document) {
    return <div className="editor-empty">ドキュメントを開いてください</div>;
  }

  return (
    <div className={`editor ${isVertical ? "vertical" : "horizontal"}`}>
      <textarea
        className="editor-textarea"
        value={document.content}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="ここにテキストを入力..."
        spellCheck={false}
      />
    </div>
  );
};
```

## ユーザーストーリーごとの実装ガイド

### User Story 1: テキスト入力と基本編集 (P1)

**実装順序**:

1. ✅ `Editor.tsx` - テキスト入力UI
2. ✅ `useEditor.ts` - カーソル管理
3. ✅ キーボードイベントハンドリング（Ctrl+A, Ctrl+C, Ctrl+V）
4. ✅ 日本語IME対応（compositionstart/compositionend）

**テスト**:
```typescript
describe("Editor - Text Input", () => {
  it("should handle Japanese IME input", () => {
    // テスト実装
  });
});
```

### User Story 2: ファイルの保存と読み込み (P1)

**実装順序**:

1. ✅ `DocumentService.save_document()` - バックエンド
2. ✅ `DocumentService.load_document()` - バックエンド
3. ✅ `IntegrityService.verify()` - 整合性チェック
4. ✅ `useDocument.ts` - フロントエンド
5. ✅ `Toolbar.tsx` - 保存・開くボタン

**テスト**:
```rust
#[tokio::test]
async fn test_save_and_load_document() {
    // 保存→読み込み→検証
}
```

### User Story 3: 自動保存 (P2)

**実装順序**:

1. ✅ `useDocument.ts` - 2秒debounceロジック
2. ✅ `StatusBar.tsx` - 「自動保存中...」表示

**テスト**:
```typescript
it("should auto-save after 2 seconds of inactivity", async () => {
  jest.useFakeTimers();
  // テスト実装
  jest.advanceTimersByTime(2000);
  // 保存が呼ばれたことを確認
});
```

### User Story 4: 縦書き・横書き切り替え (P2)

**実装順序**:

1. ✅ `editor.css` - `writing-mode: vertical-rl`
2. ✅ `StatusBar.tsx` - 切り替えボタン
3. ✅ `useState` - 縦書きフラグ管理

**テスト**:
```typescript
it("should toggle writing mode", () => {
  // ボタンクリック→CSSクラス変更確認
});
```

### User Story 5: 青空文庫形式のルビ表示 (P3)

**実装順序**:

1. ✅ `ParserService.parse_ruby()` - Rustで正規表現パース
2. ✅ `parser_service.ts` - フロント側でHTMLレンダリング
3. ✅ プレビューモード追加

**テスト**:
```rust
#[test]
fn test_parse_ruby() {
    let content = "漢字《かんじ》";
    let decorations = parse_ruby(content);
    assert_eq!(decorations.len(), 1);
    assert_eq!(decorations[0].text, "かんじ");
}
```

### User Story 6: メタデータ編集 (P3)

**実装順序**:

1. ✅ `MetadataPanel.tsx` - タイトル・著者編集UI
2. ✅ `useDocument.updateMetadata()` - 更新ロジック
3. ✅ 文字数カウント表示

**テスト**:
```typescript
it("should update metadata", () => {
  // タイトル変更→stateに反映確認
});
```

## デバッグ

### Frontend デバッグ

Chrome DevTools を使用:

```bash
npm run tauri dev
```

ブラウザで F12 → Console でログ確認

### Backend デバッグ

Rustのログを有効化:

```rust
println!("Debug: {:?}", document);
```

または`log` crateを使用:

```rust
log::info!("Document loaded: {}", path);
```

## トラブルシューティング

### 問題: IMEが正しく動作しない

**解決策**:
```css
textarea {
  ime-mode: active;
}
```

```tsx
<textarea spellCheck={false} />
```

### 問題: ファイル保存に失敗する

**原因**: 権限エラー

**解決策**:
```rust
FileService::verify_write_permissions(path)?;
```

### 問題: 整合性エラーが発生する

**原因**: ファイルが外部から編集された

**解決策**:
```typescript
if (error.code === "INTEGRITY_MISMATCH") {
  // ユーザーに再読み込みを促す
}
```

## 次のステップ

1. ✅ このガイドに従って基本実装を完了
2. ✅ `/speckit.tasks` を実行してタスクリストを生成
3. ✅ TDDに従って各タスクを実装
4. ✅ すべてのテストが通ることを確認
5. ✅ E2Eテストで統合動作を確認

## 参考資料

- [spec.md](./spec.md) - 機能仕様
- [plan.md](./plan.md) - 実装計画
- [research.md](./research.md) - 技術調査
- [data-model.md](./data-model.md) - データモデル
- [contracts/tauri-commands.md](./contracts/tauri-commands.md) - IPCコマンド仕様
