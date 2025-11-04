# Implementation Plan: エディタコア機能

**Branch**: `001-editor-core` | **Date**: 2025-11-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-editor-core/spec.md`

## Summary

Meddleは日本語クリエイティブライティングに特化したデスクトップアプリケーションです。本機能では、テキスト入力・編集、ファイル保存・読み込み、自動保存、縦書き・横書き切り替え、青空文庫形式のルビ表示、メタデータ編集を実装します。

技術スタック: **Electron + TypeScript + React**（Constitution Principle XII v1.7.0に基づく選択）

- ファイルI/O操作は<200ms要件を満たすためNode.js fs.promisesで十分
- Electronの成熟したクロスプラットフォームAPI、大規模エコシステム、開発速度を優先
- データ整合性はSHA256ハッシュ + トランザクショナルファイル操作で保証

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode), Node.js 20.x LTS
**Primary Dependencies**:

- Electron 28.x (デスクトップフレームワーク)
- React 18.x (UI レンダリング)
- Vite 5.x (ビルドツール、HMR対応)
- DOMPurify (XSS対策)
- crypto (Node.js標準、SHA256ハッシュ)
- fs-extra (トランザクショナルファイル操作)

**Storage**: ローカルファイルシステム (.meddleディレクトリ形式: content.txt + metadata.json)
**Testing**: Vitest (unit), Playwright (E2E), React Testing Library (component)
**Target Platform**: Windows 10+, macOS 12+, Linux (Ubuntu 22.04+)
**Project Type**: Desktop (Electron single-process architecture)
**Containerization**: Docker with docker-compose.yml (単一サービス、Node.js開発環境、xvfb for headless testing)
**Performance Goals**:

- ファイル読み込み <2秒 (1MBまで)
- ファイル保存 <1秒
- UI応答 <100ms (タイピング時)
- 自動保存 2秒 debounce
  **Constraints**:
- オフライン動作必須
- データ整合性100%保証（SHA256検証）
- 日本語IME完全対応（Windows/macOS/Linux）
  **Scale/Scope**:
- 単一ユーザー、シングルドキュメント編集
- ファイルサイズ上限10MB
- 6つのUser Stories (US1-US6)

## Constitution Check

_Constitution v1.7.0 準拠確認済み_

### ✅ Principle I: Data Integrity First

- SHA256コンテンツハッシュによる整合性検証実装 (FR-007)
- トランザクショナルファイル保存（temp + atomic rename）実装 (FR-013)

### ✅ Principle II: Japanese Language Optimization

- 縦書き・横書きモード切り替え (FR-009)
- 青空文庫形式ルビ記法対応 (FR-010)
- 日本語IME候補ウィンドウ位置最適化 (FR-002)

### ✅ Principle III: Clean Architecture Boundaries

- Electron IPC境界: Main Process (Node.js backend) ↔ Renderer Process (React frontend)
- contextBridge経由の型安全なIPC通信
- プロセス分離によるセキュリティ確保

### ✅ Principle IV: Type Safety Throughout

- TypeScript strict mode全面適用
- IPC通信の型定義（contracts/）
- フロントエンド・バックエンドインターフェース一致保証

### ✅ Principle XII: Type Safety & Memory Safety (v1.7.0)

- TypeScript/Electron/Node.js採用（推奨スタック）
- 性能要件: ファイルI/O <200ms（Node.js十分）
- Rustは不要（ベンチマーク未実施、premature optimization回避）

### ✅ Principle XV: Containerized Development (v1.7.0)

- 単一サービスDocker構成（Electron開発環境）
- xvfb for headless testing
- volume mount for hot-reload

### ⚠️ 複雑性リスク

なし（Constitution原則違反なし）

## Project Structure

### Documentation (this feature)

```text
specs/001-editor-core/
├── plan.md              # このファイル
├── research.md          # Phase 0: 技術調査（Electron IPC設計、IME対応調査）
├── data-model.md        # Phase 1: TypeScriptインターフェース定義
├── quickstart.md        # Phase 1: 開発環境セットアップ手順
├── contracts/           # Phase 1: IPC通信型定義
│   ├── document.ts      # Document関連IPC
│   ├── metadata.ts      # Metadata関連IPC
│   └── file.ts          # File操作関連IPC
├── spec.md              # 機能仕様（既存）
└── tasks.md             # Phase 2: 実装タスクリスト（/speckit.tasksで生成予定）
```

### Source Code (repository root)

```text
# Electron Desktop Application Structure

electron/
├── main/                # Main Process (Node.js backend)
│   ├── main.ts          # エントリポイント、BrowserWindow作成
│   ├── preload.ts       # contextBridge定義（IPC安全化）
│   ├── state.ts         # アプリケーション状態管理
│   ├── services/        # ビジネスロジック層
│   │   ├── document_service.ts      # Document操作オーケストレーション
│   │   ├── file_service.ts          # ファイルI/O（fs.promises）
│   │   ├── integrity_service.ts     # SHA256ハッシュ検証
│   │   ├── metadata_service.ts      # メタデータCRUD
│   │   └── parser_service.ts        # 青空文庫ルビパース
│   ├── models/          # データモデル
│   │   ├── document.ts  # Document, Decoration型
│   │   ├── metadata.ts  # Metadata型
│   │   └── error.ts     # MeddleError, ApiError型
│   ├── utils/           # ユーティリティ
│   │   ├── hash.ts      # SHA256計算（crypto）
│   │   └── path.ts      # パストラバーサル検証
│   └── ipc/             # IPC handlers
│       ├── document_handlers.ts     # create/save/open document
│       └── metadata_handlers.ts     # get/update metadata

src/                     # Renderer Process (React frontend)
├── main.tsx             # Reactエントリポイント
├── App.tsx              # ルートコンポーネント
├── components/          # UIコンポーネント
│   ├── Editor.tsx       # テキストエディタ（textarea、IME対応）
│   ├── Toolbar.tsx      # 新規・保存・開くボタン
│   ├── StatusBar.tsx    # 文字数、縦書き切り替え、自動保存状態
│   ├── MetadataPanel.tsx # サイドバー（タイトル、著者編集）
│   ├── PreviewPane.tsx  # ルビプレビュー
│   └── Dialog/
│       ├── ErrorDialog.tsx          # エラーダイアログ
│       └── WarningDialog.tsx        # 警告ダイアログ
├── hooks/               # カスタムフック
│   ├── useEditor.ts     # カーソル管理、キーボードイベント
│   └── useDocument.ts   # Document状態管理、IPC呼び出し
├── services/            # フロントエンドサービス
│   ├── electron_bridge.ts # IPC通信ラッパー（window.electronAPI）
│   ├── editor_service.ts # テキスト操作ユーティリティ
│   └── parser_service.ts # クライアント側ルビパース（プレビュー用）
├── contexts/
│   └── AppContext.tsx   # グローバル状態（ダイアログ管理）
├── types/               # 型定義
│   ├── document.ts      # Document, Metadata, Decoration
│   ├── errors.ts        # ApiError, ErrorCode
│   └── ipc.ts           # ElectronAPI型定義
└── styles/              # CSS
    ├── global.css       # ベーススタイル
    ├── editor.css       # エディタスタイル
    ├── vertical_text.css # 縦書きスタイル
    ├── components.css   # コンポーネントスタイル
    └── theme.css        # カラースキーム

tests/
├── unit/                # ユニットテスト（Vitest）
│   ├── backend/         # Main Process
│   │   ├── models/      # document.test.ts, metadata.test.ts
│   │   ├── services/    # *_service.test.ts
│   │   └── utils/       # hash.test.ts, path.test.ts
│   └── frontend/        # Renderer Process
│       ├── hooks/       # useEditor.test.ts, useDocument.test.ts
│       └── services/    # editor_service.test.ts, parser_service.test.ts
├── component/           # コンポーネントテスト（React Testing Library）
│   ├── Editor.test.tsx
│   ├── StatusBar.test.tsx
│   └── MetadataPanel.test.tsx
├── integration/         # 統合テスト（Playwright）
│   ├── file_operations.test.ts      # 保存・読み込み
│   ├── auto_save.test.ts            # 自動保存
│   ├── vertical_mode.test.ts        # 縦書き切り替え
│   └── ruby_preview.test.ts         # ルビ表示
└── e2e/                 # E2Eテスト（Playwright）
    └── user_workflows.test.ts       # US1-US6の完全シナリオ

# Docker環境
docker-compose.yml       # 単一サービス（Electron開発環境）
Dockerfile               # Node.js + Electron + xvfb
.env.example             # 環境変数テンプレート

# ビルド設定
package.json             # 依存関係、スクリプト
tsconfig.json            # TypeScript strict mode
vite.config.ts           # Vite設定（Electron plugin）
electron-builder.yml     # パッケージング設定（Windows/macOS/Linux）
```

**Structure Decision**: Electron Desktop Application（Option 1変形）

- Main Process（electron/main/）とRenderer Process（src/）を明確に分離
- IPC通信層（electron/main/ipc/）でセキュリティ境界を定義
- Constitutionの「Clean Architecture Boundaries」原則に準拠
- サービス層（services/）でビジネスロジックを集約、テスト容易性確保

## Architecture Decisions

### 1. Electron IPC通信パターン

**Main Process (backend):**

```typescript
// electron/main/ipc/document_handlers.ts
import { ipcMain } from "electron";
import { DocumentService } from "../services/document_service";

export function registerDocumentHandlers(documentService: DocumentService) {
  ipcMain.handle("document:create", async () => {
    try {
      const doc = await documentService.createDocument();
      return { success: true, data: doc };
    } catch (error) {
      return {
        success: false,
        error: { code: "CREATE_FAILED", message: error.message },
      };
    }
  });

  ipcMain.handle(
    "document:save",
    async (event, path: string, document: Document) => {
      // ... 実装
    },
  );
}
```

**Preload Script (security bridge):**

```typescript
// electron/main/preload.ts
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  document: {
    create: () => ipcRenderer.invoke("document:create"),
    save: (path: string, doc: Document) =>
      ipcRenderer.invoke("document:save", path, doc),
    open: (path: string) => ipcRenderer.invoke("document:open", path),
  },
  // ... 他のAPI
});
```

**Renderer Process (frontend):**

```typescript
// src/services/electron_bridge.ts
export class ElectronBridge {
  async createDocument(): Promise<Result<Document, ApiError>> {
    const result = await window.electronAPI.document.create();
    if (!result.success) throw new ApiError(result.error);
    return result.data;
  }
}
```

### 2. トランザクショナルファイル保存

**実装パターン（Node.js fs.promises + fs-extra）:**

```typescript
// electron/main/services/file_service.ts
import fs from "fs-extra";
import path from "path";
import os from "os";

export class FileService {
  async saveDocumentTransactional(
    docPath: string,
    content: string,
    metadata: Metadata,
  ): Promise<void> {
    // 1. 一時ディレクトリ作成
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "meddle-"));

    try {
      // 2. 一時ディレクトリに書き込み
      await fs.writeFile(path.join(tempDir, "content.txt"), content, "utf-8");
      await fs.writeFile(
        path.join(tempDir, "metadata.json"),
        JSON.stringify(metadata),
        "utf-8",
      );

      // 3. 整合性ハッシュ計算・検証
      const hash = await this.integrityService.calculateHash(content);
      if (hash !== metadata.content_hash) throw new Error("Hash mismatch");

      // 4. アトミックリネーム（既存ディレクトリを置き換え）
      const backupPath = `${docPath}.backup`;
      if (await fs.pathExists(docPath)) {
        await fs.move(docPath, backupPath, { overwrite: true });
      }
      await fs.move(tempDir, docPath, { overwrite: true });
      await fs.remove(backupPath); // バックアップ削除（オプション）
    } catch (error) {
      // ロールバック
      await fs.remove(tempDir);
      throw error;
    }
  }
}
```

### 3. 日本語IME対応

**CSS設定（縦書き・横書き両対応）:**

```css
/* src/styles/vertical_text.css */
.editor-vertical {
  writing-mode: vertical-rl;
  text-orientation: upright;
}

.editor-horizontal {
  writing-mode: horizontal-tb;
}

/* IME候補ウィンドウ位置調整（Electron Chromium依存） */
textarea {
  ime-mode: active; /* 廃止予定だが互換性のため記載 */
}
```

**React実装:**

```typescript
// src/components/Editor.tsx
export const Editor: React.FC<{ isVertical: boolean }> = ({ isVertical }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // IME composition tracking
  const [isComposing, setIsComposing] = useState(false);

  return (
    <textarea
      ref={textareaRef}
      className={isVertical ? 'editor-vertical' : 'editor-horizontal'}
      onCompositionStart={() => setIsComposing(true)}
      onCompositionEnd={() => setIsComposing(false)}
      onKeyDown={(e) => {
        // IME変換中はショートカット無効化
        if (isComposing && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
        }
      }}
    />
  );
};
```

### 4. 青空文庫ルビパース

**Backend（Main Process）実装:**

```typescript
// electron/main/services/parser_service.ts
export class ParserService {
  parseRuby(text: string): Decoration[] {
    const rubyPattern = /([一-龯ぁ-んァ-ン]+)《([ぁ-んァ-ン]+)》/g;
    const decorations: Decoration[] = [];
    let match;

    while ((match = rubyPattern.exec(text)) !== null) {
      decorations.push({
        decoration_type: "ruby",
        start: match.index,
        end: match.index + match[0].length,
        text: match[2], // ルビテキスト
      });
    }

    return decorations;
  }
}
```

**Frontend（Preview）実装:**

```typescript
// src/services/parser_service.ts
export function highlightRuby(text: string): string {
  return text.replace(
    /([一-龯ぁ-んァ-ン]+)《([ぁ-んァ-ン]+)》/g,
    "<ruby>$1<rt>$2</rt></ruby>",
  );
}
```

### 5. セキュリティ設定

**Electron Security Best Practices:**

```typescript
// electron/main/main.ts
const mainWindow = new BrowserWindow({
  width: 1200,
  height: 800,
  webPreferences: {
    preload: path.join(__dirname, "preload.js"),
    nodeIntegration: false, // 無効化必須
    contextIsolation: true, // 有効化必須
    sandbox: true, // サンドボックス化
  },
});

// CSP設定
mainWindow.webContents.session.webRequest.onHeadersReceived(
  (details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": ["default-src 'self'; script-src 'self'"],
      },
    });
  },
);
```

**パストラバーサル対策:**

```typescript
// electron/main/utils/path.ts
import path from "path";

export function validatePath(userPath: string, allowedBaseDir: string): string {
  const normalized = path.normalize(userPath);
  const resolved = path.resolve(allowedBaseDir, normalized);

  // allowedBaseDir外へのアクセスを拒否
  if (!resolved.startsWith(allowedBaseDir)) {
    throw new Error("Path traversal detected");
  }

  return resolved;
}
```

## Testing Strategy

### TDD必須（Constitution Principle VIII）

1. **テスト → 実装の順序厳守**
   - 各タスクで先にテストを作成
   - テストが`FAIL`することを確認
   - 実装してテストが`PASS`することを確認

2. **テストカバレッジ目標**
   - ユニットテスト: 90%以上（services/, models/, utils/）
   - 統合テスト: 全User Stories（US1-US6）
   - E2Eテスト: クリティカルパス（新規作成→編集→保存→再読み込み）

3. **テストフレームワーク**
   - **Vitest**: ユニットテスト（高速、Vite統合）
   - **React Testing Library**: コンポーネントテスト（ユーザー視点）
   - **Playwright**: 統合・E2Eテスト（実Electronプロセス）

### テスト例

**ユニットテスト（Vitest）:**

```typescript
// tests/unit/backend/services/integrity_service.test.ts
import { describe, it, expect } from "vitest";
import { IntegrityService } from "@/electron/main/services/integrity_service";

describe("IntegrityService", () => {
  it("SHA256ハッシュを正しく計算する", async () => {
    const service = new IntegrityService();
    const content = "テストコンテンツ";
    const hash = await service.calculateHash(content);

    expect(hash).toHaveLength(64); // SHA256は64文字
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("同じコンテンツは同じハッシュを生成する", async () => {
    const service = new IntegrityService();
    const content = "こんにちは世界";

    const hash1 = await service.calculateHash(content);
    const hash2 = await service.calculateHash(content);

    expect(hash1).toBe(hash2);
  });
});
```

**コンポーネントテスト（React Testing Library）:**

```typescript
// tests/component/Editor.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Editor } from '@/components/Editor';
import { describe, it, expect } from 'vitest';

describe('Editor', () => {
  it('日本語テキストを入力できる', () => {
    render(<Editor isVertical={false} />);
    const textarea = screen.getByRole('textbox');

    fireEvent.change(textarea, { target: { value: 'こんにちは' } });

    expect(textarea).toHaveValue('こんにちは');
  });

  it('縦書きモードでCSSクラスが変更される', () => {
    const { rerender } = render(<Editor isVertical={false} />);
    const textarea = screen.getByRole('textbox');

    expect(textarea).toHaveClass('editor-horizontal');

    rerender(<Editor isVertical={true} />);
    expect(textarea).toHaveClass('editor-vertical');
  });
});
```

**統合テスト（Playwright + Electron）:**

```typescript
// tests/integration/file_operations.test.ts
import { test, expect } from "@playwright/test";
import { _electron as electron } from "playwright";

test("ファイル保存→再読み込みで内容が保持される", async () => {
  const app = await electron.launch({ args: ["."] });
  const window = await app.firstWindow();

  // 1. テキスト入力
  await window.fill("textarea", "テスト文書内容");

  // 2. 保存
  await window.click('button:has-text("保存")');
  await window.fill('input[type="file"]', "/tmp/test.meddle");

  // 3. アプリ再起動
  await app.close();
  const app2 = await electron.launch({ args: ["."] });
  const window2 = await app2.firstWindow();

  // 4. ファイルを開く
  await window2.click('button:has-text("開く")');
  await window2.fill('input[type="file"]', "/tmp/test.meddle");

  // 5. 内容確認
  const content = await window2.inputValue("textarea");
  expect(content).toBe("テスト文書内容");

  await app2.close();
});
```

## Performance Benchmarks

**測定ツール**: Node.js `perf_hooks` + Chrome DevTools

```typescript
// tests/benchmarks/file_io.bench.ts
import { performance } from "perf_hooks";
import { FileService } from "@/electron/main/services/file_service";

async function benchmarkSave() {
  const service = new FileService();
  const content = "あ".repeat(500_000); // 1MB相当

  const start = performance.now();
  await service.saveDocument("/tmp/bench.meddle", content, metadata);
  const end = performance.now();

  console.log(`保存時間: ${end - start}ms`); // 目標: <1000ms
}
```

## Phase 0 Outputs (Next Steps)

`/speckit.plan`コマンドは以下のドキュメントを生成します:

1. **research.md**: Electron IPC設計調査、日本語IME対応調査、トランザクショナルファイル操作調査
2. **data-model.md**: TypeScriptインターフェース定義（Document, Metadata, Decoration, EditorState）
3. **quickstart.md**: Docker環境セットアップ、開発サーバー起動、テスト実行手順
4. **contracts/**: IPC通信型定義（document.ts, metadata.ts, file.ts）

## Complexity Tracking

該当なし（Constitution原則違反なし）

---

**次のステップ**:

1. このplan.mdをレビュー
2. `/speckit.tasks`で実装タスクリスト生成（tasks.mdをElectron構成に基づいて再生成）
3. `/speckit.analyze`で最終整合性確認
