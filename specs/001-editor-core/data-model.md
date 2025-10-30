# Data Model: エディタコア機能

**Created**: 2025-10-30
**Feature**: 001-editor-core
**Purpose**: エンティティ、属性、関係性、バリデーションルールの定義

## エンティティ概要

エディタコア機能では以下の4つの主要エンティティを定義します：

1. **Document**: ドキュメント全体（メタデータ + コンテンツ + 装飾）
2. **Metadata**: ドキュメントのメタ情報（タイトル、著者、日時、ハッシュ）
3. **Decoration**: テキストの装飾情報（ルビ、強調など）
4. **EditorState**: エディタの現在の状態（UI層）

## Entity: Document

### 説明
ドキュメント全体を表現する中心的なエンティティ。メタデータ、本文コンテンツ、装飾情報を保持。

### 属性

| 属性名 | 型 | 必須 | 説明 | バリデーション |
|--------|-----|------|------|----------------|
| metadata | Metadata | ✅ | ドキュメントのメタデータ | Metadataエンティティの検証に準拠 |
| content | String | ✅ | 青空文庫形式のテキスト本文 | 最大1MB（Phase 1）、UTF-8エンコード |
| decorations | Array<Decoration> | ✅ | テキスト装飾情報の配列 | 空配列も許可、各要素はDecorationエンティティに準拠 |

### TypeScript型定義

```typescript
export interface Document {
  metadata: Metadata;
  content: string;
  decorations: Decoration[];
}
```

### Rust型定義

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Document {
    pub metadata: Metadata,
    pub content: String,
    #[serde(skip)]  // シリアライズしない（メモリ上のみ）
    pub decorations: Vec<Decoration>,
}
```

### バリデーションルール

1. **content長さ**: Phase 1では1MB（約50万文字）まで
2. **UTF-8エンコード**: 不正なUTF-8シーケンスはエラー
3. **metadata整合性**: metadata.content_hash は content のSHA256と一致する必要あり
4. **decorations範囲**: 各decorationのstart/endはcontent内の有効なバイト位置

### 状態遷移

```
[新規作成] → Document { metadata: default, content: "", decorations: [] }
            ↓
[テキスト入力] → content更新、decorations再パース
            ↓
[保存] → metadata.content_hash更新、metadata.updated_at更新
            ↓
[読み込み] → ファイルからデシリアライズ、整合性検証
```

## Entity: Metadata

### 説明
ドキュメントのメタ情報。作成者、日時、バージョン、整合性ハッシュを管理。

### 属性

| 属性名 | 型 | 必須 | 説明 | バリデーション |
|--------|-----|------|------|----------------|
| title | String | ✅ | ドキュメントのタイトル | 1文字以上、255文字以下 |
| author | String | ✅ | 著者名 | 1文字以上、255文字以下 |
| created_at | DateTime | ✅ | 作成日時（ISO8601） | 過去の日時、現在より未来は不可 |
| updated_at | DateTime | ✅ | 更新日時（ISO8601） | created_at以降 |
| version | String | ✅ | ドキュメントバージョン | Semantic Versioning形式（例: "1.0"） |
| content_hash | String | ✅ | コンテンツのSHA256ハッシュ | 64文字の16進数文字列 |

### TypeScript型定義

```typescript
export interface Metadata {
  title: string;
  author: string;
  created_at: string; // ISO8601形式
  updated_at: string; // ISO8601形式
  version: string;
  content_hash: string;
}
```

### Rust型定義

```rust
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Metadata {
    pub title: String,
    pub author: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub version: String,
    pub content_hash: String,
}
```

### バリデーションルール

1. **title**: 空文字列不可、255文字以内、制御文字禁止
2. **author**: 空文字列不可、255文字以内
3. **created_at**: ISO8601形式、過去または現在
4. **updated_at**: ISO8601形式、created_at以降
5. **version**: セマンティックバージョニング（例: "1.0", "1.2"）
6. **content_hash**: 正確に64文字、16進数のみ（0-9a-f）

### デフォルト値

```rust
impl Metadata {
    pub fn new(title: String, author: String) -> Self {
        let now = Utc::now();
        Self {
            title,
            author,
            created_at: now,
            updated_at: now,
            version: "1.0".to_string(),
            content_hash: String::new(), // 保存時に計算
        }
    }
}
```

## Entity: Decoration

### 説明
テキストの装飾情報。ルビ、太字、斜体、強調などを表現。Phase 1ではルビのみサポート。

### 属性

| 属性名 | 型 | 必須 | 説明 | バリデーション |
|--------|-----|------|------|----------------|
| decoration_type | String | ✅ | 装飾の種類 | "ruby", "bold", "italic", "emphasis"のいずれか |
| start | Number | ✅ | 装飾開始位置（バイトオフセット） | 0以上、content.len()未満 |
| end | Number | ✅ | 装飾終了位置（バイトオフセット） | startより大、content.len()以下 |
| text | String | ✅ | 装飾テキスト（ルビの場合はルビテキスト） | 空文字列も許可 |

### TypeScript型定義

```typescript
export type DecorationType = "ruby" | "bold" | "italic" | "emphasis";

export interface Decoration {
  decoration_type: DecorationType;
  start: number;
  end: number;
  text: string;
}
```

### Rust型定義

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Decoration {
    pub decoration_type: String,
    pub start: usize,
    pub end: usize,
    pub text: String,
}
```

### バリデーションルール

1. **decoration_type**: 許可された値のみ（Phase 1では"ruby"のみ使用）
2. **start**: 0以上、content長さ未満
3. **end**: startより大きい、content長さ以下
4. **start/end**: UTF-8文字境界に位置する必要あり（バイト境界チェック）
5. **text**: ルビの場合、ひらがな・カタカナ推奨（バリデーションは緩い）

### ルビの例

```
入力: "漢字《かんじ》"
↓
Decoration {
  decoration_type: "ruby",
  start: 0,      // "漢字" の開始位置
  end: 6,        // "漢字" の終了位置（UTF-8で各3バイト）
  text: "かんじ"  // ルビテキスト
}
```

## Entity: EditorState

### 説明
エディタのUI状態を管理するエンティティ。フロントエンド専用（永続化しない）。

### 属性

| 属性名 | 型 | 必須 | 説明 | バリデーション |
|--------|-----|------|------|----------------|
| document | Document \| null | ✅ | 現在開いているドキュメント | nullまたは有効なDocument |
| isLoading | Boolean | ✅ | 読み込み中フラグ | true/false |
| isDirty | Boolean | ✅ | 未保存フラグ | true/false |
| lastSavedAt | String \| null | ✅ | 最終保存日時 | nullまたはISO8601 |
| cursorPosition | Number | ✅ | カーソル位置（バイトオフセット） | 0以上、content.len()以下 |
| selectionStart | Number | ✅ | 選択開始位置 | 0以上 |
| selectionEnd | Number | ✅ | 選択終了位置 | selectionStart以上 |
| documentPath | String \| null | ✅ | 現在のファイルパス | nullまたは有効なパス |

### TypeScript型定義

```typescript
export interface EditorState {
  document: Document | null;
  isLoading: boolean;
  isDirty: boolean;
  lastSavedAt: string | null;
  cursorPosition: number;
  selectionStart: number;
  selectionEnd: number;
  documentPath: string | null;
}
```

### 状態遷移

```
[初期状態]
EditorState {
  document: null,
  isLoading: false,
  isDirty: false,
  lastSavedAt: null,
  cursorPosition: 0,
  selectionStart: 0,
  selectionEnd: 0,
  documentPath: null
}

[ファイル読み込み開始]
isLoading: true

[ファイル読み込み完了]
document: loaded_document
isLoading: false
lastSavedAt: now
documentPath: "/path/to/file.meddle"

[テキスト編集]
isDirty: true
cursorPosition: updated

[自動保存完了]
isDirty: false
lastSavedAt: now
```

## エンティティ関係図

```
┌─────────────────┐
│  EditorState    │ (フロントエンド専用、永続化なし)
│ ─────────────── │
│ - document      │─────┐
│ - isLoading     │     │
│ - isDirty       │     │
│ - lastSavedAt   │     │
│ - cursorPosition│     │
│ - documentPath  │     │
└─────────────────┘     │
                        │ 1
                        ↓
                ┌───────────────┐
                │   Document    │ (中心エンティティ)
                │ ───────────── │
                │ - metadata    │────┐ 1
                │ - content     │    │
                │ - decorations │─┐  │
                └───────────────┘ │  │
                                  │  │
                              0-N │  │
                                  ↓  ↓ 1
                    ┌──────────────┐ ┌──────────────┐
                    │  Decoration  │ │   Metadata   │
                    │ ──────────── │ │ ──────────── │
                    │ - type       │ │ - title      │
                    │ - start      │ │ - author     │
                    │ - end        │ │ - created_at │
                    │ - text       │ │ - updated_at │
                    └──────────────┘ │ - version    │
                                     │ - hash       │
                                     └──────────────┘
```

## ファイルシステム表現

```
document.meddle/                # ディレクトリ
├── content.txt                 # プレーンテキスト（UTF-8）
│   例: "これは漢字《かんじ》のテストです。"
│
└── metadata.json               # JSON形式
    {
      "title": "サンプルドキュメント",
      "author": "山田太郎",
      "created_at": "2025-10-30T10:00:00Z",
      "updated_at": "2025-10-30T10:30:00Z",
      "version": "1.0",
      "content_hash": "a3b2c1..."
    }
```

## バリデーション実装例

### Rust側バリデーション

```rust
impl Document {
    pub fn validate(&self) -> Result<(), String> {
        // メタデータバリデーション
        self.metadata.validate()?;

        // コンテンツ長チェック
        if self.content.len() > 1_000_000 {
            return Err("Content exceeds 1MB limit".to_string());
        }

        // UTF-8チェック（Rustの文字列は自動的にUTF-8）

        // 装飾のバイト位置チェック
        for dec in &self.decorations {
            if dec.start >= self.content.len() || dec.end > self.content.len() {
                return Err("Decoration out of bounds".to_string());
            }
            if !self.content.is_char_boundary(dec.start)
                || !self.content.is_char_boundary(dec.end) {
                return Err("Decoration not on character boundary".to_string());
            }
        }

        Ok(())
    }
}

impl Metadata {
    pub fn validate(&self) -> Result<(), String> {
        if self.title.is_empty() || self.title.len() > 255 {
            return Err("Title must be 1-255 characters".to_string());
        }

        if self.author.is_empty() || self.author.len() > 255 {
            return Err("Author must be 1-255 characters".to_string());
        }

        if self.updated_at < self.created_at {
            return Err("updated_at must be after created_at".to_string());
        }

        if self.content_hash.len() != 64 {
            return Err("content_hash must be 64 characters".to_string());
        }

        if !self.content_hash.chars().all(|c| c.is_ascii_hexdigit()) {
            return Err("content_hash must be hexadecimal".to_string());
        }

        Ok(())
    }
}
```

### TypeScript側バリデーション

```typescript
export function validateMetadata(metadata: Metadata): string[] {
  const errors: string[] = [];

  if (!metadata.title || metadata.title.length > 255) {
    errors.push("タイトルは1〜255文字である必要があります");
  }

  if (!metadata.author || metadata.author.length > 255) {
    errors.push("著者名は1〜255文字である必要があります");
  }

  if (new Date(metadata.updated_at) < new Date(metadata.created_at)) {
    errors.push("更新日時は作成日時より後である必要があります");
  }

  if (!/^[0-9a-f]{64}$/.test(metadata.content_hash)) {
    errors.push("コンテンツハッシュが不正です");
  }

  return errors;
}
```

## データマイグレーション戦略

### バージョン1.0（現在）

- 現在の構造がバージョン1.0
- `metadata.version = "1.0"`

### 将来のバージョン（例: 1.1）

```json
{
  "title": "...",
  "author": "...",
  "version": "1.1",
  "new_field": "...",  // 新フィールド追加
  ...
}
```

**マイグレーション方針**:
1. `version`フィールドを読み取り
2. バージョンに応じたパーサーを使用
3. 新バージョンで保存時は自動アップグレード
4. 下位互換性を維持（古いバージョンも読み込み可能）

## エンティティのライフサイクル

### 新規ドキュメント作成

```
1. Metadata::new(title, author) でメタデータ作成
2. Document::new(metadata, "") で空のドキュメント作成
3. EditorState に設定
4. ユーザーがテキスト入力
5. 保存時に content_hash を計算
```

### 既存ドキュメント読み込み

```
1. ファイルパスを指定
2. content.txt と metadata.json を読み込み
3. metadata.content_hash と実際のcontentハッシュを比較
4. 一致: Document を作成
5. 不一致: IntegrityMismatch エラー
6. decorationsをパース（content から）
7. EditorState に設定
```

### ドキュメント保存

```
1. content の SHA256 を計算
2. metadata.content_hash を更新
3. metadata.updated_at を現在時刻に更新
4. 一時ディレクトリに content.txt と metadata.json を書き込み
5. アトミックに本番ディレクトリに置き換え
6. EditorState.isDirty = false
```

## テストデータ

### 最小限のドキュメント

```json
{
  "metadata": {
    "title": "Test",
    "author": "Tester",
    "created_at": "2025-10-30T00:00:00Z",
    "updated_at": "2025-10-30T00:00:00Z",
    "version": "1.0",
    "content_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  },
  "content": "",
  "decorations": []
}
```

### ルビを含むドキュメント

```
content.txt:
これは漢字《かんじ》のテストです。

decorations (パース後):
[
  {
    "decoration_type": "ruby",
    "start": 9,
    "end": 15,
    "text": "かんじ"
  }
]
```

## まとめ

このデータモデルは以下を保証します：

- ✅ 型安全性（TypeScript + Rust）
- ✅ データ整合性（SHA256ハッシュ）
- ✅ バリデーション（厳密なルール）
- ✅ 拡張性（バージョン管理、将来の装飾追加）
- ✅ 人間可読性（プレーンテキスト + JSON）
- ✅ Constitution準拠（全14原則に適合）
