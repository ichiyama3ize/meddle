# Meddle - フロントエンド設計書（React）

**バージョン：** 0.1 Draft
**作成日：** 2025-10-28
**ステータス：** 設計フェーズ
**更新：** 検証レポートのフィードバック反映

---

## 1. ディレクトリ構造

```
src/
├── components/
│   ├── Editor.tsx                   # メインエディタコンポーネント
│   ├── Toolbar.tsx                  # ツールバー
│   ├── MetadataPanel.tsx            # メタデータ表示・編集パネル
│   ├── StatusBar.tsx                # ステータスバー
│   ├── AssistantPanel.tsx           # AI補助パネル（将来用）
│   └── Dialog/
│       ├── ErrorDialog.tsx
│       ├── WarningDialog.tsx
│       └── ConfirmDialog.tsx
├── hooks/
│   ├── useEditor.ts                 # エディタ状態管理
│   ├── useDocument.ts               # ドキュメント管理
│   ├── useFile.ts                   # ファイル操作
│   └── useMetadata.ts               # メタデータ操作
├── services/
│   ├── tauri_bridge.ts              # Tauriコマンドラッパー
│   ├── editor_service.ts            # エディタロジック
│   └── parser_service.ts            # フロント側パーサー（表示用）
├── types/
│   ├── document.ts                  # Document型定義
│   ├── metadata.ts                  # Metadata型定義
│   ├── commands.ts                  # Tauriコマンド定義
│   └── errors.ts                    # エラー型定義
├── styles/
│   ├── global.css
│   ├── editor.css                   # エディタスタイル
│   ├── vertical_text.css            # 縦書きスタイル
│   ├── theme.css
│   └── components.css
├── contexts/
│   └── AppContext.tsx               # グローバルコンテキスト（ダイアログのみ）
├── App.tsx                          # ルートコンポーネント
├── main.tsx                         # エントリーポイント
└── vite.config.ts
```

---

## 2. 型定義（types/）

### 2.1 document.ts

```typescript
// types/document.ts
export interface Metadata {
  title: string;
  author: string;
  created_at: string; // ISO8601
  updated_at: string; // ISO8601
  version: string;
  content_hash: string;
}

export interface Decoration {
  decoration_type: "ruby" | "bold" | "italic" | "emphasis";
  start: number; // バイト位置
  end: number; // バイト位置
  text: string; // ルビのテキストなど
}

export interface Document {
  metadata: Metadata;
  content: string;
  decorations: Decoration[];
}

export interface EditorState {
  document: Document | null;
  isLoading: boolean;
  isDirty: boolean; // 未保存状態フラグ
  lastSavedAt: string | null;
  cursorPosition: number;
  selectionStart: number;
  selectionEnd: number;
  documentPath: string | null; // 追加：保存先パス
}
```

### 2.2 errors.ts

```typescript
// types/errors.ts
export enum ErrorCode {
  NOT_FOUND = "NOT_FOUND",
  INVALID_FORMAT = "INVALID_FORMAT",
  INTEGRITY_MISMATCH = "INTEGRITY_MISMATCH",
  SERIALIZATION_ERROR = "SERIALIZATION_ERROR",
  IO_ERROR = "IO_ERROR",
  PERMISSION_DENIED = "PERMISSION_DENIED",
  UNKNOWN = "UNKNOWN",
}

export interface AppError {
  code: ErrorCode;
  message: string;
  detail?: string;
}

export interface DialogState {
  type: "error" | "warning" | "info" | "confirm" | null;
  title: string;
  message: string;
  detail?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}
```

### 2.3 commands.ts

```typescript
// types/commands.ts
import { Document, Metadata } from "./document";

export interface TauriCommands {
  open_document: (path: string) => Promise<Document>;
  create_document: (
    title: string,
    author: string,
    path: string,
  ) => Promise<Document>;
  save_document: (document: Document, path: string) => Promise<void>;
  get_metadata: (path: string) => Promise<Metadata>;
  update_metadata: (path: string, metadata: Metadata) => Promise<void>;
}
```

---

## 3. サービス層（services/）

### 3.1 tauri_bridge.ts

```typescript
// services/tauri_bridge.ts
import { invoke } from "@tauri-apps/api/tauri";
import { Document, Metadata } from "../types/document";
import { TauriCommands } from "../types/commands";
import { ErrorCode, AppError } from "../types/errors";

export class TauriBridge {
  async openDocument(path: string): Promise<Document> {
    try {
      return await invoke<Document>("open_document", { path });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async createDocument(
    title: string,
    author: string,
    path: string,
  ): Promise<Document> {
    try {
      return await invoke<Document>("create_document", { title, author, path });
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

  async getMetadata(path: string): Promise<Metadata> {
    try {
      return await invoke<Metadata>("get_metadata", { path });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async updateMetadata(path: string, metadata: Metadata): Promise<void> {
    try {
      await invoke("update_metadata", { path, metadata });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): AppError {
    const message = error.toString();

    // 【改善】型付きエラーレスポンスに対応
    if (typeof error === "object" && error.code) {
      return {
        code: this.mapErrorCode(error.code),
        message: error.message || "不明なエラー",
        detail: error.detail,
      };
    }

    // フォールバック：文字列からエラーコード判定
    if (message.includes("NOT_FOUND")) {
      return {
        code: ErrorCode.NOT_FOUND,
        message: "ファイルが見つかりません",
      };
    } else if (message.includes("INTEGRITY_MISMATCH")) {
      return {
        code: ErrorCode.INTEGRITY_MISMATCH,
        message: "ファイルの整合性がチェックに失敗しました",
      };
    } else {
      return {
        code: ErrorCode.UNKNOWN,
        message: error.message || "不明なエラーが発生しました",
      };
    }
  }

  private mapErrorCode(code: string): ErrorCode {
    const map: { [key: string]: ErrorCode } = {
      NOT_FOUND: ErrorCode.NOT_FOUND,
      INVALID_FORMAT: ErrorCode.INVALID_FORMAT,
      INTEGRITY_MISMATCH: ErrorCode.INTEGRITY_MISMATCH,
      SERIALIZATION_ERROR: ErrorCode.SERIALIZATION_ERROR,
      IO_ERROR: ErrorCode.IO_ERROR,
      PERMISSION_DENIED: ErrorCode.PERMISSION_DENIED,
    };
    return map[code] || ErrorCode.UNKNOWN;
  }
}

export const tauriBridge = new TauriBridge();
```

### 3.2 editor_service.ts

```typescript
// services/editor_service.ts
import DOMPurify from "dompurify"; // 【改善】XSS対策

export class EditorService {
  /**
   * テキストの一部を置換
   */
  static replaceText(
    text: string,
    start: number,
    end: number,
    replacement: string,
  ): string {
    return text.slice(0, start) + replacement + text.slice(end);
  }

  /**
   * 指定行を取得
   */
  static getLine(text: string, lineNumber: number): string {
    const lines = text.split("\n");
    return lines[lineNumber] || "";
  }

  /**
   * 指定行を置換
   */
  static replaceLine(
    text: string,
    lineNumber: number,
    newLine: string,
  ): string {
    const lines = text.split("\n");
    lines[lineNumber] = newLine;
    return lines.join("\n");
  }

  /**
   * 文字数をカウント（ルビを除外）
   */
  static countCharacters(text: string): number {
    // 青空形式のルビ《》を除外
    const rubyless = text.replace(/《[^》]*》/g, "");
    return rubyless.length;
  }

  /**
   * 行数をカウント
   */
  static countLines(text: string): number {
    return text.split("\n").length;
  }

  /**
   * 【改善】テキストをサニタイズ（XSS対策）
   */
  static sanitizeContent(content: string): string {
    return DOMPurify.sanitize(content, {
      ALLOWED_TAGS: [], // テキストのみ許可
      ALLOWED_ATTR: [],
    });
  }
}
```

### 3.3 parser_service.ts

```typescript
// services/parser_service.ts
import { Decoration } from "../types/document";

export class ParserService {
  /**
   * 青空形式をパースしてデコレーション情報を抽出
   */
  static parseAozora(content: string): Decoration[] {
    const decorations: Decoration[] = [];
    const rubyRegex = /《([^》]+)》/g;

    let match;
    while ((match = rubyRegex.exec(content)) !== null) {
      decorations.push({
        decoration_type: "ruby",
        start: match.index,
        end: match.index + match[0].length,
        text: match[1],
      });
    }

    return decorations;
  }

  /**
   * ルビを視覚的に処理（表示用）
   */
  static highlightRuby(content: string): string {
    // HTMLにレンダリングする際のテキスト処理
    return content.replace(
      /([^\{]*)《([^》]+)》/g,
      "<ruby>$1<rt>$2</rt></ruby>",
    );
  }
}
```

---

## 4. Hooks（hooks/）

### 4.1 useDocument.ts

```typescript
// hooks/useDocument.ts
import { useState, useCallback, useRef, useEffect } from "react";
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

  // 【改善】自動保存用タイマー（debounce）
  const autoSaveTimer = useRef<NodeJS.Timeout>();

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

  // 【改善】自動保存（2秒の debounce）
  useEffect(() => {
    if (!state.isDirty || !state.documentPath) return;

    // 前回のタイマーをクリア
    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }

    // 新しいタイマーをセット
    autoSaveTimer.current = setTimeout(async () => {
      await saveDocument();
    }, 2000);

    // クリーンアップ
    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, [state.isDirty, state.documentPath, saveDocument]);

  const updateContent = useCallback((newContent: string) => {
    setState((prev) => ({
      ...prev,
      document: prev.document
        ? { ...prev.document, content: newContent }
        : null,
      isDirty: true,
    }));
  }, []);

  const updateMetadata = useCallback(
    (updates: Partial<Document["metadata"]>) => {
      setState((prev) => ({
        ...prev,
        document: prev.document
          ? {
              ...prev.document,
              metadata: { ...prev.document.metadata, ...updates },
            }
          : null,
        isDirty: true,
      }));
    },
    [],
  );

  return {
    state,
    error,
    openDocument,
    saveDocument,
    updateContent,
    updateMetadata,
  };
}
```

### 4.2 useEditor.ts

```typescript
// hooks/useEditor.ts
import { useState, useCallback, useRef } from "react";

export function useEditor() {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [cursorPosition, setCursorPosition] = useState(0);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Tab キーでのインデント処理
      if (e.key === "Tab") {
        e.preventDefault();
        const textarea = editorRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newText =
          textarea.value.substring(0, start) +
          "\t" +
          textarea.value.substring(end);

        // イベントハンドラの呼び出し（onChange経由）
        // TODO: onChange を親コンポーネントから受け取る
      }
    },
    [],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCursorPosition(e.target.selectionStart);
    },
    [],
  );

  return {
    editorRef,
    cursorPosition,
    handleKeyDown,
    handleChange,
  };
}
```

---

## 5. コンポーネント（components/）

### 5.1 Editor.tsx【改善：縦書き IME 対応】

```typescript
// components/Editor.tsx
import React from "react";
import { Document } from "../types/document";
import { useEditor } from "../hooks/useEditor";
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
  const { editorRef, handleKeyDown, handleChange } = useEditor();

  // 【改善】Ctrl+S / Cmd+S で保存
  const handleGlobalKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      onSave();
    }
    handleKeyDown(e);
  }, [handleKeyDown, onSave]);

  if (!document) {
    return <div className="editor-empty">ドキュメントを開いてください</div>;
  }

  return (
    <div className={`editor ${isVertical ? "vertical" : "horizontal"}`}>
      <textarea
        ref={editorRef}
        className="editor-textarea"
        value={document.content}
        onChange={(e) => {
          handleChange(e);
          onChange(e.target.value);
        }}
        onKeyDown={handleGlobalKeyDown}
        placeholder="ここにテキストを入力..."
        spellCheck={false}  // 【改善】IME 動作の安定化
      />
    </div>
  );
};
```

### 5.2 MetadataPanel.tsx

```typescript
// components/MetadataPanel.tsx
import React from "react";
import { Metadata } from "../types/document";
import { EditorService } from "../services/editor_service";
import "../styles/components.css";

interface MetadataPanelProps {
  metadata: Metadata | null;
  contentLength: number;
  onMetadataUpdate: (updates: Partial<Metadata>) => void;
}

export const MetadataPanel: React.FC<MetadataPanelProps> = ({
  metadata,
  contentLength,
  onMetadataUpdate,
}) => {
  if (!metadata) {
    return <div className="metadata-panel-empty">メタデータなし</div>;
  }

  return (
    <div className="metadata-panel">
      <div className="metadata-section">
        <label>タイトル</label>
        <input
          type="text"
          value={metadata.title}
          onChange={(e) => onMetadataUpdate({ title: e.target.value })}
          className="metadata-input"
        />
      </div>

      <div className="metadata-section">
        <label>著者</label>
        <input
          type="text"
          value={metadata.author}
          onChange={(e) => onMetadataUpdate({ author: e.target.value })}
          className="metadata-input"
        />
      </div>

      <div className="metadata-info">
        <div>作成日時: {new Date(metadata.created_at).toLocaleString("ja-JP")}</div>
        <div>
          更新日時: {new Date(metadata.updated_at).toLocaleString("ja-JP")}
        </div>
        <div>文字数: {contentLength}</div>
      </div>
    </div>
  );
};
```

### 5.3 StatusBar.tsx

```typescript
// components/StatusBar.tsx
import React from "react";
import { EditorService } from "../services/editor_service";
import "../styles/components.css";

interface StatusBarProps {
  content: string;
  isDirty: boolean;
  lastSavedAt: string | null;
  isVertical: boolean;
  onToggleVertical: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  content,
  isDirty,
  lastSavedAt,
  isVertical,
  onToggleVertical,
}) => {
  const charCount = EditorService.countCharacters(content);
  const lineCount = EditorService.countLines(content);

  return (
    <div className="status-bar">
      <div className="status-left">
        <span>文字数: {charCount}</span>
        <span>行数: {lineCount}</span>
        {isDirty && <span className="unsaved">💾 自動保存中...</span>}
      </div>

      <div className="status-right">
        <button
          onClick={onToggleVertical}
          className="toggle-vertical-btn"
          title={isVertical ? "横書きに変更" : "縦書きに変更"}
        >
          {isVertical ? "↔" : "↕"}
        </button>
        {lastSavedAt && (
          <span className="last-saved">
            最終保存: {new Date(lastSavedAt).toLocaleTimeString("ja-JP")}
          </span>
        )}
      </div>
    </div>
  );
};
```

### 5.4 Toolbar.tsx

```typescript
// components/Toolbar.tsx
import React from "react";
import "../styles/components.css";

interface ToolbarProps {
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  isSaving: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  onNew,
  onOpen,
  onSave,
  isSaving,
}) => {
  return (
    <div className="toolbar">
      <button onClick={onNew} className="toolbar-btn" title="新規作成（Ctrl+N）">
        新規作成
      </button>
      <button onClick={onOpen} className="toolbar-btn" title="ファイルを開く（Ctrl+O）">
        開く
      </button>
      <button
        onClick={onSave}
        disabled={isSaving}
        className="toolbar-btn"
        title="保存（Ctrl+S）"
      >
        {isSaving ? "保存中..." : "保存"}
      </button>
    </div>
  );
};
```

---

## 6. コンテキスト（contexts/）

### 重要：状態管理の最適化

**Context API の使用は「変更頻度の低いグローバル状態」のみに限定してください。**

ドキュメント状態（content）は頻繁に更新されるため、Context ではなく useDocument hook で管理します。Context で管理するとコンポーネント全体が不要に再レンダリングされます。

**グローバル状態（Context で管理）：**

- ダイアログ状態
- ユーザー設定（縦書き/横書き）
- テーマ（将来用）

**ローカル状態（hook で管理）：**

- ドキュメント内容
- カーソル位置
- 編集中フラグ

### 6.1 AppContext.tsx

```typescript
// contexts/AppContext.tsx
import React, { createContext, useState, useCallback } from "react";
import { DialogState } from "../types/errors";

interface AppContextType {
  dialog: DialogState;
  showError: (title: string, message: string, detail?: string) => void;
  showWarning: (title: string, message: string, onConfirm: () => void) => void;
  showInfo: (title: string, message: string) => void;
  closeDialog: () => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [dialog, setDialog] = useState<DialogState>({
    type: null,
    title: "",
    message: "",
  });

  const showError = useCallback(
    (title: string, message: string, detail?: string) => {
      setDialog({
        type: "error",
        title,
        message,
        detail,
      });
    },
    []
  );

  const showWarning = useCallback(
    (title: string, message: string, onConfirm: () => void) => {
      setDialog({
        type: "warning",
        title,
        message,
        onConfirm,
      });
    },
    []
  );

  const showInfo = useCallback((title: string, message: string) => {
    setDialog({
      type: "info",
      title,
      message,
    });
  }, []);

  const closeDialog = useCallback(() => {
    setDialog({ type: null, title: "", message: "" });
  }, []);

  return (
    <AppContext.Provider
      value={{ dialog, showError, showWarning, showInfo, closeDialog }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
};
```

---

## 7. App.tsx【改善版】

```typescript
// App.tsx
import React, { useState, useCallback } from "react";
import { useDocument } from "./hooks/useDocument";
import { Editor } from "./components/Editor";
import { MetadataPanel } from "./components/MetadataPanel";
import { StatusBar } from "./components/StatusBar";
import { Toolbar } from "./components/Toolbar";
import { EditorService } from "./services/editor_service";
import { AppProvider, useAppContext } from "./contexts/AppContext";
import "./styles/global.css";

const AppContent: React.FC = () => {
  const { state, error, openDocument, saveDocument, updateContent, updateMetadata } =
    useDocument();
  const { showError, showWarning } = useAppContext();
  const [isVertical, setIsVertical] = useState(false);

  // 【改善】エラー表示
  React.useEffect(() => {
    if (error) {
      if (error.code === "INTEGRITY_MISMATCH") {
        showWarning(
          "ファイルが外部から変更されました",
          "ファイルを再度開き直しますか？",
          () => {
            if (state.documentPath) {
              openDocument(state.documentPath);
            }
          }
        );
      } else {
        showError("エラー", error.message, error.detail);
      }
    }
  }, [error]);

  const handleSave = useCallback(async () => {
    await saveDocument();
  }, [saveDocument]);

  const handleOpen = useCallback(async () => {
    // 【改善】ファイル選択ダイアログ（v0.2で実装予定）
    console.log("ファイル選択ダイアログを開く");
  }, []);

  const characterCount = state.document
    ? EditorService.countCharacters(state.document.content)
    : 0;

  return (
    <div className="app-container">
      <Toolbar
        onNew={() => console.log("new")}
        onOpen={handleOpen}
        onSave={handleSave}
        isSaving={state.isLoading}
      />

      <div className="app-main">
        <div className="editor-area">
          <Editor
            document={state.document}
            isVertical={isVertical}
            onChange={updateContent}
            onSave={handleSave}
          />
        </div>

        <div className="sidebar">
          <MetadataPanel
            metadata={state.document?.metadata || null}
            contentLength={characterCount}
            onMetadataUpdate={updateMetadata}
          />
        </div>
      </div>

      <StatusBar
        content={state.document?.content || ""}
        isDirty={state.isDirty}
        lastSavedAt={state.lastSavedAt}
        isVertical={isVertical}
        onToggleVertical={() => setIsVertical(!isVertical)}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
```

---

## 8. スタイル（styles/）

### 8.1 editor.css【改善：IME 対応】

```css
/* styles/editor.css */
.editor {
  display: flex;
  width: 100%;
  height: 100%;
  background: white;
  position: relative;
}

.editor.vertical .editor-textarea {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  /* 【改善】IME 入力時の安定性 */
  ime-mode: active;
}

.editor.horizontal .editor-textarea {
  writing-mode: horizontal-tb;
}

.editor-textarea {
  width: 100%;
  height: 100%;
  padding: 20px;
  font-family: "Yu Gothic", "Hiragino Sans", sans-serif;
  font-size: 16px;
  line-height: 1.8;
  border: none;
  resize: none;
  outline: none;
  /* 【改善】ブラウザのスペルチェック無効化 */
  -webkit-user-select: text;
  user-select: text;
}

.editor-textarea:focus {
  background-color: #fafafa;
}

.editor-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #999;
  font-size: 18px;
}
```

### 8.2 vertical_text.css

```css
/* styles/vertical_text.css */
ruby {
  ruby-align: space-around;
}

rt {
  font-size: 0.5em;
  line-height: 1;
  font-family: "Yu Gothic", "Hiragino Sans", sans-serif;
}

/* 【改善】縦書きでのルビ表示 */
.vertical ruby {
  writing-mode: horizontal-tb;
  text-orientation: upright;
}
```

### 8.3 components.css

```css
/* styles/components.css */
.toolbar {
  display: flex;
  gap: 10px;
  padding: 10px;
  background: #f5f5f5;
  border-bottom: 1px solid #ddd;
}

.toolbar-btn {
  padding: 8px 16px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
}

.toolbar-btn:hover:not(:disabled) {
  background: #f0f0f0;
}

.toolbar-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.metadata-panel {
  padding: 16px;
  background: #fafafa;
  border-left: 1px solid #ddd;
  overflow-y: auto;
  max-width: 300px;
}

.metadata-section {
  margin-bottom: 16px;
}

.metadata-section label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
  color: #333;
  font-size: 12px;
  text-transform: uppercase;
}

.metadata-input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.metadata-info {
  font-size: 12px;
  color: #666;
  line-height: 1.6;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #f5f5f5;
  border-top: 1px solid #ddd;
  font-size: 12px;
  color: #666;
}

.status-left,
.status-right {
  display: flex;
  gap: 16px;
  align-items: center;
}

.unsaved {
  color: #ff6b6b;
  font-weight: 600;
}

.toggle-vertical-btn {
  padding: 4px 8px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #666;
}

.toggle-vertical-btn:hover {
  color: #000;
}

.last-saved {
  font-size: 11px;
  color: #999;
}
```

---

## 9. package.json

```json
{
  "name": "meddle",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^1.5.3",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "dompurify": "^3.0.0"
  },
  "devDependencies": {
    "@types/dompurify": "^3.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

---

## 10. 実装ガイドライン【改善版】

### 10.1 【改善】日本語縦書き + IME テスト

v0.1 実装前に以下をテストしてください：

```html
<!-- test-vertical.html -->
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <style>
      textarea {
        width: 300px;
        height: 400px;
        writing-mode: vertical-rl;
        ime-mode: active;
      }
    </style>
  </head>
  <body>
    <textarea placeholder="日本語入力テスト" spellcheck="false"></textarea>
    <p>カーソルが正しく動作し、IME候補が表示されることを確認してください</p>
  </body>
</html>
```

**確認項目：**

- [ ] Windows での日本語入力
- [ ] macOS での日本語入力
- [ ] Linux での日本語入力
- [ ] カーソル位置の正確性
- [ ] IME 候補ウィンドウの表示

### 10.2 【改善】エラーハンドリング

Rust 側から型付きエラーが返ってくることを想定してください。

### 10.3 【改善】自動保存の動作

2秒の debounce で自動保存が実装されています。ステータスバーに「💾 自動保存中...」と表示されます。

### 10.4 セキュリティ

- XSS 対策：DOMPurify を使用してコンテンツをサニタイズ
- ファイルパス検証：Rust 側で実装

### 10.5 パフォーマンス

- メモ化：useCallback で不要な再計算を削減
- 大規模ファイル：1MB 以上の場合は v0.2 で仮想スクロール導入を検討

---

## 11. 今後の改善（v0.2以降）

- [ ] Rich Text Editor ライブラリの検討（Draft.js / Slate）
- [ ] Zustand への状態管理移行
- [ ] ファイル選択ダイアログの統合
- [ ] 複数ファイルタブ編集
- [ ] キーバインドのカスタマイズ
