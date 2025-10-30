# Tauri IPC Commands: エディタコア機能

**Created**: 2025-10-30
**Feature**: 001-editor-core
**Purpose**: フロントエンド↔バックエンド間のIPCコマンド定義

## 概要

Tauriの`invoke`関数を使用してフロントエンドからバックエンドのRust関数を呼び出します。すべてのコマンドはJSON形式でデータをやり取りし、エラーは`ApiError`型で返却されます。

## 共通型定義

### ApiError (エラーレスポンス)

すべてのコマンドは失敗時に以下の構造のエラーを返します。

```typescript
interface ApiError {
  code: string;           // エラーコード
  message: string;        // 日本語エラーメッセージ
  detail?: string;        // 詳細情報（オプション）
}
```

**エラーコード一覧**:

| コード | 説明 | 例 |
|--------|------|-----|
| `NOT_FOUND` | ファイルが見つからない | 指定されたパスにファイルが存在しない |
| `INVALID_FORMAT` | ファイル形式が不正 | metadata.jsonのJSON構文エラー |
| `INTEGRITY_MISMATCH` | 整合性エラー | ハッシュ値が一致しない |
| `SERIALIZATION_ERROR` | シリアライズエラー | JSONのパースまたは生成に失敗 |
| `IO_ERROR` | I/Oエラー | ディスク読み書き失敗 |
| `PERMISSION_DENIED` | 権限エラー | 読み取り専用ファイルへの書き込み試行 |
| `PARSE_ERROR` | パースエラー | ルビ記法のパースに失敗 |

## Command 1: `open_document`

### 説明
指定されたパスからドキュメントを読み込みます。ファイルの整合性を検証し、decorationsをパースします。

### TypeScript Signature

```typescript
async function open_document(path: string): Promise<Document>
```

### Rust Signature

```rust
#[tauri::command]
pub async fn open_document(
    path: String,
    state: State<'_, AppState>,
) -> Result<Document, ApiError>
```

### パラメータ

| 名前 | 型 | 必須 | 説明 |
|------|-----|------|------|
| path | string | ✅ | `.meddle`ディレクトリへの絶対パス |

### 戻り値

**成功時**: `Document`オブジェクト

```typescript
{
  metadata: {
    title: "サンプルドキュメント",
    author: "山田太郎",
    created_at: "2025-10-30T10:00:00Z",
    updated_at: "2025-10-30T10:30:00Z",
    version: "1.0",
    content_hash: "a3b2c1d4..."
  },
  content: "これは漢字《かんじ》のテストです。",
  decorations: [
    {
      decoration_type: "ruby",
      start: 9,
      end: 15,
      text: "かんじ"
    }
  ]
}
```

**失敗時**: `ApiError`

```typescript
{
  code: "NOT_FOUND",
  message: "ファイルが見つかりません",
  detail: "/path/to/file.meddle"
}
```

### エラーケース

| エラーコード | 発生条件 |
|-------------|---------|
| `NOT_FOUND` | 指定されたパスにファイルが存在しない |
| `INVALID_FORMAT` | metadata.jsonまたはcontent.txtが不正 |
| `INTEGRITY_MISMATCH` | ハッシュ値が一致しない（外部編集検知） |
| `PERMISSION_DENIED` | ファイルの読み取り権限がない |
| `IO_ERROR` | ディスクエラー |

### 使用例

```typescript
import { invoke } from "@tauri-apps/api/tauri";
import type { Document, ApiError } from "@/types/document";

try {
  const document = await invoke<Document>("open_document", {
    path: "/Users/username/Documents/my-doc.meddle"
  });

  console.log(`読み込み完了: ${document.metadata.title}`);
  console.log(`文字数: ${document.content.length}`);

} catch (error) {
  const apiError = error as ApiError;

  if (apiError.code === "INTEGRITY_MISMATCH") {
    console.error("ファイルが外部から変更されました");
    // ユーザーに再読み込みを促す
  } else {
    console.error(`エラー: ${apiError.message}`);
  }
}
```

## Command 2: `create_document`

### 説明
新しいドキュメントを作成し、指定されたパスに保存します。

### TypeScript Signature

```typescript
async function create_document(
  title: string,
  author: string,
  path: string
): Promise<Document>
```

### Rust Signature

```rust
#[tauri::command]
pub async fn create_document(
    title: String,
    author: String,
    path: String,
    state: State<'_, AppState>,
) -> Result<Document, ApiError>
```

### パラメータ

| 名前 | 型 | 必須 | 説明 |
|------|-----|------|------|
| title | string | ✅ | ドキュメントのタイトル（1〜255文字） |
| author | string | ✅ | 著者名（1〜255文字） |
| path | string | ✅ | 保存先の絶対パス |

### 戻り値

**成功時**: 作成された`Document`オブジェクト

```typescript
{
  metadata: {
    title: "新しいドキュメント",
    author: "山田太郎",
    created_at: "2025-10-30T10:00:00Z",
    updated_at: "2025-10-30T10:00:00Z",
    version: "1.0",
    content_hash: "e3b0c44..." // 空文字列のSHA256
  },
  content: "",
  decorations: []
}
```

**失敗時**: `ApiError`

### エラーケース

| エラーコード | 発生条件 |
|-------------|---------|
| `INVALID_FORMAT` | titleまたはauthorが空文字列、または255文字超 |
| `PERMISSION_DENIED` | 指定されたパスに書き込み権限がない |
| `IO_ERROR` | ディスクエラー、容量不足 |

### 使用例

```typescript
try {
  const document = await invoke<Document>("create_document", {
    title: "新しい小説",
    author: "山田太郎",
    path: "/Users/username/Documents/new-novel.meddle"
  });

  console.log("ドキュメント作成完了");

} catch (error) {
  const apiError = error as ApiError;
  console.error(`作成失敗: ${apiError.message}`);
}
```

## Command 3: `save_document`

### 説明
ドキュメントを指定されたパスに保存します。トランザクション処理により、保存中のクラッシュでもデータ破損を防ぎます。

### TypeScript Signature

```typescript
async function save_document(
  document: Document,
  path: string
): Promise<void>
```

### Rust Signature

```rust
#[tauri::command]
pub async fn save_document(
    document: Document,
    path: String,
    state: State<'_, AppState>,
) -> Result<(), ApiError>
```

### パラメータ

| 名前 | 型 | 必須 | 説明 |
|------|-----|------|------|
| document | Document | ✅ | 保存するドキュメント |
| path | string | ✅ | 保存先の絶対パス |

### 戻り値

**成功時**: `void`（エラーなし）

**失敗時**: `ApiError`

### エラーケース

| エラーコード | 発生条件 |
|-------------|---------|
| `PERMISSION_DENIED` | ファイルまたはディレクトリに書き込み権限がない |
| `IO_ERROR` | ディスクエラー、容量不足 |
| `SERIALIZATION_ERROR` | metadata.jsonのシリアライズに失敗 |

### 処理の流れ

1. `document.content`のSHA256ハッシュを計算
2. `metadata.content_hash`を更新
3. `metadata.updated_at`を現在時刻に更新
4. 一時ディレクトリに`content.txt`と`metadata.json`を書き込み
5. アトミックに本番ディレクトリに置き換え（トランザクション）
6. 失敗時は自動ロールバック

### 使用例

```typescript
try {
  await invoke("save_document", {
    document: currentDocument,
    path: "/Users/username/Documents/my-doc.meddle"
  });

  console.log("保存完了");
  setIsDirty(false);
  setLastSavedAt(new Date().toISOString());

} catch (error) {
  const apiError = error as ApiError;

  if (apiError.code === "PERMISSION_DENIED") {
    alert("ファイルへの書き込み権限がありません");
  } else {
    alert(`保存に失敗しました: ${apiError.message}`);
  }
}
```

## Command 4: `get_metadata`

### 説明
ドキュメントのメタデータのみを読み込みます。コンテンツは読み込まないため高速です。

### TypeScript Signature

```typescript
async function get_metadata(path: string): Promise<Metadata>
```

### Rust Signature

```rust
#[tauri::command]
pub async fn get_metadata(
    path: String,
    state: State<'_, AppState>,
) -> Result<Metadata, ApiError>
```

### パラメータ

| 名前 | 型 | 必須 | 説明 |
|------|-----|------|------|
| path | string | ✅ | `.meddle`ディレクトリへの絶対パス |

### 戻り値

**成功時**: `Metadata`オブジェクト

```typescript
{
  title: "サンプルドキュメント",
  author: "山田太郎",
  created_at: "2025-10-30T10:00:00Z",
  updated_at: "2025-10-30T10:30:00Z",
  version: "1.0",
  content_hash: "a3b2c1d4..."
}
```

**失敗時**: `ApiError`

### エラーケース

| エラーコード | 発生条件 |
|-------------|---------|
| `NOT_FOUND` | ファイルが見つからない |
| `INVALID_FORMAT` | metadata.jsonが不正 |
| `IO_ERROR` | ディスクエラー |

### 使用例

```typescript
// ファイル一覧でメタデータだけを表示
const files = ["/path/to/doc1.meddle", "/path/to/doc2.meddle"];

for (const path of files) {
  try {
    const metadata = await invoke<Metadata>("get_metadata", { path });
    console.log(`${metadata.title} by ${metadata.author}`);
  } catch (error) {
    console.error(`読み込み失敗: ${path}`);
  }
}
```

## Command 5: `update_metadata`

### 説明
ドキュメントのメタデータのみを更新します。`content_hash`と`updated_at`は自動的に更新されます。

### TypeScript Signature

```typescript
async function update_metadata(
  path: string,
  metadata: Metadata
): Promise<void>
```

### Rust Signature

```rust
#[tauri::command]
pub async fn update_metadata(
    path: String,
    metadata: Metadata,
    state: State<'_, AppState>,
) -> Result<(), ApiError>
```

### パラメータ

| 名前 | 型 | 必須 | 説明 |
|------|-----|------|------|
| path | string | ✅ | `.meddle`ディレクトリへの絶対パス |
| metadata | Metadata | ✅ | 更新するメタデータ |

### 戻り値

**成功時**: `void`

**失敗時**: `ApiError`

### エラーケース

| エラーコード | 発生条件 |
|-------------|---------|
| `NOT_FOUND` | ファイルが見つからない |
| `INVALID_FORMAT` | metadataのバリデーションエラー |
| `PERMISSION_DENIED` | 書き込み権限がない |
| `IO_ERROR` | ディスクエラー |

### 処理の流れ

1. 既存の`content.txt`を読み込む
2. コンテンツのSHA256ハッシュを再計算
3. `metadata.content_hash`を更新
4. `metadata.updated_at`を現在時刻に更新
5. `metadata.json`を保存

### 使用例

```typescript
// タイトルと著者を変更
const updatedMetadata = {
  ...currentMetadata,
  title: "新しいタイトル",
  author: "鈴木花子"
};

try {
  await invoke("update_metadata", {
    path: documentPath,
    metadata: updatedMetadata
  });

  console.log("メタデータ更新完了");

} catch (error) {
  const apiError = error as ApiError;
  console.error(`更新失敗: ${apiError.message}`);
}
```

## エラーハンドリングパターン

### 汎用エラーハンドラ

```typescript
async function invokeWithErrorHandling<T>(
  command: string,
  args: Record<string, unknown>
): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    const apiError = error as ApiError;

    switch (apiError.code) {
      case "NOT_FOUND":
        showError("ファイルが見つかりません", apiError.message);
        break;
      case "INTEGRITY_MISMATCH":
        showWarning(
          "ファイルが外部から変更されました",
          "再度開き直しますか？",
          () => {
            // 再読み込み処理
          }
        );
        break;
      case "PERMISSION_DENIED":
        showError("権限エラー", "ファイルへのアクセス権限がありません");
        break;
      default:
        showError("エラー", apiError.message);
    }

    throw error;
  }
}
```

### 自動保存のエラーハンドリング

```typescript
async function autoSave() {
  try {
    await invoke("save_document", {
      document: currentDocument,
      path: documentPath
    });

    setStatusMessage("自動保存完了");

  } catch (error) {
    const apiError = error as ApiError;

    // 自動保存失敗は警告のみ（エディタは継続）
    console.warn(`自動保存失敗: ${apiError.message}`);
    setStatusMessage("自動保存失敗（手動保存してください）");
  }
}
```

## パフォーマンス考慮事項

### コマンド実行時間の目標

| コマンド | 目標時間 | 備考 |
|---------|---------|------|
| `open_document` | < 2秒 | 1MBファイルまで |
| `create_document` | < 1秒 | 空ドキュメント |
| `save_document` | < 1秒 | トランザクション処理含む |
| `get_metadata` | < 100ms | メタデータのみ |
| `update_metadata` | < 500ms | ハッシュ再計算含む |

### 最適化戦略

1. **大容量ファイル**: Phase 2でストリーム処理を検討
2. **並列処理**: 複数ファイルの読み込みは並列化可能
3. **キャッシング**: メタデータはフロント側でキャッシュ

## セキュリティ考慮事項

### パス検証

すべてのパス引数はバックエンド側で検証されます：

```rust
fn is_safe_path(path: &Path) -> bool {
    // ディレクトリトラバーサル対策
    path.components().all(|c| {
        matches!(c, std::path::Component::Normal(_))
    })
}
```

### 入力サニタイゼーション

- `title`, `author`: 制御文字を除去
- `content`: UTF-8バリデーション
- `path`: 絶対パスのみ許可

## テスト

### Rustユニットテスト

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_open_document() {
        // テスト実装
    }

    #[tokio::test]
    async fn test_save_document_transactional() {
        // トランザクション処理のテスト
    }
}
```

### TypeScript統合テスト

```typescript
describe("Tauri Commands", () => {
  it("should create and open document", async () => {
    const doc = await invoke<Document>("create_document", {
      title: "Test",
      author: "Tester",
      path: testPath
    });

    expect(doc.metadata.title).toBe("Test");

    const loaded = await invoke<Document>("open_document", {
      path: testPath
    });

    expect(loaded.metadata.title).toBe("Test");
  });
});
```

## まとめ

このIPCコントラクトは以下を保証します：

- ✅ 型安全性（TypeScript ↔ Rust）
- ✅ エラーハンドリング（構造化エラー）
- ✅ パフォーマンス（目標時間の設定）
- ✅ セキュリティ（パス検証、入力サニタイゼーション）
- ✅ テスタビリティ（ユニット・統合テスト）
