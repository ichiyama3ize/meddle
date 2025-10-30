# Research: エディタコア機能

**Created**: 2025-10-30
**Feature**: 001-editor-core
**Purpose**: 技術選択の根拠とベストプラクティスの調査結果

## 技術スタック決定事項

### Frontend: React + TypeScript

**Decision**: React 18.2+ と TypeScript 5.3+ を使用

**Rationale**:
- React: コンポーネントベースの UI 構築に最適、豊富なエコシステム
- TypeScript: 型安全性により実装時のバグを削減、IDE サポート充実
- Tauri との相性: `@tauri-apps/api` が TypeScript サポートを提供
- 日本語開発者コミュニティが大きく、情報が豊富

**Alternatives Considered**:
- Vue.js: React より学習コストが低いが、Tauri との統合事例が少ない
- Svelte: パフォーマンスは優れるが、エコシステムが小さい
- Vanilla JS: 開発効率が低く、保守性に難あり

### Backend: Rust + Tauri

**Decision**: Rust 1.75+ と Tauri 1.x を使用

**Rationale**:
- Rust: メモリ安全性、並行性、ゼロコスト抽象化
- Tauri: 軽量（Electron比）、ネイティブ API アクセス、セキュリティ重視
- ファイル I/O の信頼性: Rust の所有権システムがデータ破損を防ぐ
- クロスプラットフォーム: Windows/macOS/Linux 対応

**Alternatives Considered**:
- Electron: バンドルサイズが大きい（100MB+）、メモリ消費が多い
- NW.js: Electron と同様の欠点、コミュニティが小さい
- Native (Swift/Kotlin): プラットフォームごとに実装が必要、開発コスト高

### ファイル形式: .meddle ディレクトリ形式

**Decision**: ディレクトリベースのファイル形式
```
document.meddle/
├── content.txt      # 青空文庫形式のプレーンテキスト
└── metadata.json    # メタデータ (JSON)
```

**Rationale**:
- 人間が読める形式（ベンダーロックインなし）
- 将来の拡張性（画像、添付ファイル追加が容易）
- バージョン管理システム（Git）との親和性
- テキストエディタでの直接編集が可能

**Alternatives Considered**:
- 単一ファイル（.meddle.json）: 大容量ファイルでパース遅延
- バイナリ形式: 人間が読めない、ツール依存
- SQLite: 過剰な複雑性、ファイル破損リスク

## 日本語IME対応のベストプラクティス

### 課題

日本語IMEは変換候補ウィンドウの位置、変換中のテキスト処理、縦書きモードでの動作に特有の問題がある。

### 解決策

**1. textarea 要素の最適化**

```css
textarea {
  ime-mode: active;          /* IME を常に有効化 */
  writing-mode: vertical-rl; /* 縦書き時 */
  text-orientation: mixed;   /* 日本語文字の向き */
}
```

**2. spellCheck の無効化**

```tsx
<textarea spellCheck={false} />
```

英語スペルチェックが日本語入力を妨げるため無効化。

**3. compositionstart/compositionend イベント処理**

```tsx
const [isComposing, setIsComposing] = useState(false);

<textarea
  onCompositionStart={() => setIsComposing(true)}
  onCompositionEnd={() => setIsComposing(false)}
  onKeyDown={(e) => {
    if (isComposing) return; // IME 変換中は処理しない
    // キーボードショートカット処理
  }}
/>
```

**4. プラットフォーム別テスト**

- Windows: MS-IME, Google 日本語入力
- macOS: 日本語IM
- Linux: iBus, Fcitx

### 参考資料

- MDN: Composition Events
- React: Handling IME in Controlled Components
- Tauri: Window Event Handling

## ファイル整合性検証

### SHA256ハッシュの使用

**Decision**: SHA256を使用してコンテンツの整合性を検証

**Rationale**:
- 衝突耐性が高い（SHA1より安全）
- パフォーマンスと安全性のバランスが良い
- Rustの`sha2` crateで簡単に実装可能

**Implementation**:

```rust
use sha2::{Sha256, Digest};

fn calculate_hash(content: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(content.as_bytes());
    format!("{:x}", hasher.finalize())
}
```

**Verification Flow**:

1. ファイル保存時: コンテンツのハッシュを計算し metadata.json に保存
2. ファイル読み込み時: コンテンツのハッシュを再計算し、metadata と比較
3. 不一致時: IntegrityMismatch エラーを返し、ユーザーに警告

**Alternatives Considered**:
- MD5: 衝突攻撃に脆弱（非推奨）
- SHA512: 過剰（パフォーマンスコスト高）
- CRC32: ハッシュではなくチェックサム（セキュリティ不足）

## トランザクション型ファイル保存

### 課題

ファイル保存中にクラッシュやディスク容量不足が発生すると、ファイルが部分的に書き込まれた状態になり、データが破損する。

### 解決策: Atomic Swap パターン

**Flow**:

1. 一時ディレクトリを作成（`tempfile` crate 使用）
2. 一時ディレクトリに content.txt と metadata.json を書き込み
3. すべての書き込みが成功したら、一時ディレクトリを本番ディレクトリに置き換え（atomic rename）
4. 失敗時は一時ディレクトリを削除（自動ロールバック）

**Implementation**:

```rust
use tempfile::tempdir;
use std::fs;

pub fn save_transactional(document: &Document, path: &Path) -> Result<()> {
    // 1. 一時ディレクトリ作成
    let temp_dir = tempdir()?;
    let temp_path = temp_dir.path();

    // 2. 一時ディレクトリに書き込み
    fs::write(temp_path.join("content.txt"), &document.content)?;
    fs::write(temp_path.join("metadata.json"),
              serde_json::to_string_pretty(&document.metadata)?)?;

    // 3. バックアップ作成
    let backup_path = format!("{}.backup", path.display());
    if path.exists() {
        fs::rename(path, &backup_path)?;
    }

    // 4. アトミックswap
    match fs::rename(temp_path, path) {
        Ok(()) => {
            // 成功: バックアップ削除
            if Path::new(&backup_path).exists() {
                fs::remove_dir_all(&backup_path)?;
            }
            Ok(())
        }
        Err(e) => {
            // 失敗: バックアップから復元
            if Path::new(&backup_path).exists() {
                fs::rename(&backup_path, path)?;
            }
            Err(e.into())
        }
    }
}
```

**Benefits**:
- アトミック性: 保存は完全に成功するか、完全に失敗するか
- データ損失なし: 失敗時は元の状態に戻る
- クラッシュセーフ: 途中でクラッシュしてもファイルは破損しない

**Alternatives Considered**:
- 直接上書き: 途中で失敗するとデータ破損
- Write-Ahead Log: 過剰な複雑性（データベースでは有効）
- Copy-on-Write: ディスク使用量が倍になる

## 自動保存の実装パターン

### Debounce パターン

**Decision**: 2秒の debounce を使用

**Rationale**:
- ユーザーが連続して入力中は保存をトリガーしない（I/O負荷軽減）
- 入力停止後2秒で自動保存（タイミングとして適切）
- クラッシュ時のデータ損失を最小化

**Implementation** (React):

```tsx
const [isDirty, setIsDirty] = useState(false);
const autoSaveTimer = useRef<NodeJS.Timeout>();

useEffect(() => {
  if (!isDirty) return;

  // 前回のタイマーをクリア
  if (autoSaveTimer.current) {
    clearTimeout(autoSaveTimer.current);
  }

  // 新しいタイマーをセット
  autoSaveTimer.current = setTimeout(async () => {
    await saveDocument();
    setIsDirty(false);
  }, 2000);

  // クリーンアップ
  return () => {
    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }
  };
}, [isDirty, saveDocument]);
```

**Alternatives Considered**:
- Throttle: 一定間隔で保存（I/O負荷が高い）
- 即時保存: すべてのキーストロークで保存（パフォーマンス問題）
- 定期保存（例: 30秒ごと）: 最大30秒のデータ損失リスク

## 縦書きCSS実装

### CSS Writing Modes

**Decision**: `writing-mode: vertical-rl` を使用

**Rationale**:
- W3C標準の CSS Writing Modes Level 3
- ブラウザサポート充実（Chrome, Firefox, Safari, Edge）
- 日本語の自然な表示（右から左）

**Implementation**:

```css
.editor.vertical .editor-textarea {
  writing-mode: vertical-rl;      /* 縦書き、右から左 */
  text-orientation: mixed;        /* 日本語文字の向き */
}

/* ルビの縦書き対応 */
.vertical ruby {
  writing-mode: horizontal-tb;    /* ルビは横書き */
  text-orientation: upright;      /* 文字を立てる */
}

rt {
  font-size: 0.5em;               /* ルビのサイズ */
  line-height: 1;
}
```

**Browser Support**:
- Chrome 48+
- Firefox 41+
- Safari 10.1+
- Edge 12+

**Alternatives Considered**:
- JavaScriptによる文字回転: パフォーマンス低下、複雑
- SVG/Canvas: 選択・コピーができない
- transform: rotate(): レイアウトが崩れる

## 青空文庫形式パーサー

### 正規表現パターン

**Decision**: Rust の `regex` crate でパース

**Pattern**:
```rust
let ruby_regex = Regex::new(r"([^\{《]*)《([^》]+)》").unwrap();
```

**Rationale**:
- 青空文庫の標準的なルビ記法: `漢字《かんじ》`
- 正規表現でシンプルに実装可能
- パフォーマンス: Rust の regex は高速

**Implementation**:

```rust
pub fn parse_ruby(content: &str) -> Vec<Decoration> {
    let ruby_regex = Regex::new(r"([^\{《]*)《([^》]+)》").unwrap();
    let mut decorations = Vec::new();

    for cap in ruby_regex.captures_iter(content) {
        let base_text = cap.get(1).map_or("", |m| m.as_str());
        let ruby_text = cap.get(2).map_or("", |m| m.as_str());
        let start = cap.get(0).unwrap().start();
        let end = cap.get(0).unwrap().end();

        decorations.push(Decoration {
            decoration_type: "ruby".to_string(),
            start,
            end,
            text: ruby_text.to_string(),
        });
    }

    decorations
}
```

**Edge Cases**:
- 不完全な記法（`漢字《かんじ`）: マッチしない → プレーンテキストとして表示
- ネストしたルビ: 非対応（青空文庫形式ではサポート外）
- 空のルビ（`漢字《》`）: マッチするが空文字列

**Alternatives Considered**:
- 手書きパーサー: 複雑、バグが入りやすい
- PEG (Parsing Expression Grammar): 過剰な複雑性
- HTML パーサー: ルビ記法はHTMLではない

## エラーハンドリング戦略

### 型付きエラーレスポンス

**Decision**: Rust 側で `ApiError` 型を定義し、フロントエンドで処理

**Type Definition**:

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiError {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

pub enum MeddleError {
    FileNotFound(String),
    InvalidFormat(String),
    IntegrityMismatch { expected: String, actual: String },
    SerializationError(String),
    IoError(io::Error),
    PermissionDenied(String),
    ParseError(String),
}

impl MeddleError {
    pub fn to_api_error(self) -> ApiError {
        ApiError {
            code: self.code().to_string(),
            message: self.to_string(),
            detail: None,
        }
    }
}
```

**Frontend Handling**:

```tsx
try {
  const doc = await invoke<Document>("open_document", { path });
} catch (error: ApiError) {
  if (error.code === "INTEGRITY_MISMATCH") {
    showWarning("ファイルが外部から変更されました", "再度開き直しますか？");
  } else {
    showError("エラー", error.message);
  }
}
```

**Rationale**:
- エラーの種類ごとに適切な UI 処理が可能
- デバッグ時にエラーコードで検索しやすい
- 日本語エラーメッセージでユーザーフレンドリー

## パフォーマンス最適化

### React Re-render 最適化

**Strategy**:
1. Context API は低頻度状態のみ（ダイアログ、設定）
2. ドキュメント状態は `useDocument` hook で管理
3. `useCallback` でコールバックをメモ化
4. `useMemo` で高コスト計算をメモ化

**Example**:

```tsx
const updateContent = useCallback((newContent: string) => {
  setState((prev) => ({
    ...prev,
    document: prev.document
      ? { ...prev.document, content: newContent }
      : null,
    isDirty: true,
  }));
}, []);

const characterCount = useMemo(
  () => EditorService.countCharacters(content),
  [content]
);
```

### Rust 側の最適化

**Strategy**:
1. 不要なクローンを避ける（`&` 参照を使用）
2. 大容量ファイルは将来的にストリーム処理
3. ハッシュ計算は非同期化（`tokio::task::spawn_blocking`）

**Example**:

```rust
pub async fn calculate_hash_async(content: &str) -> Result<String> {
    let content_owned = content.to_string();
    tokio::task::spawn_blocking(move || {
        let mut hasher = Sha256::new();
        hasher.update(content_owned.as_bytes());
        Ok(format!("{:x}", hasher.finalize()))
    })
    .await
    .map_err(|_| MeddleError::IoError(...))?
}
```

## セキュリティ考慮事項

### 1. XSS 対策

**Decision**: DOMPurify を使用してコンテンツをサニタイズ

```tsx
import DOMPurify from "dompurify";

const sanitizedContent = DOMPurify.sanitize(content, {
  ALLOWED_TAGS: [],  // テキストのみ許可
  ALLOWED_ATTR: [],
});
```

### 2. パストラバーサル対策

**Decision**: ファイルパスを検証

```rust
fn is_safe_path(path: &Path) -> bool {
    path.components().all(|c| {
        matches!(c, std::path::Component::Normal(_))
    })
}
```

### 3. ファイルパーミッション検証

**Decision**: 保存前に書き込み権限を確認

```rust
pub fn verify_write_permissions(path: &Path) -> Result<()> {
    if let Ok(metadata) = path.metadata() {
        if metadata.permissions().readonly() {
            return Err(MeddleError::PermissionDenied(...));
        }
    }
    Ok(())
}
```

## テスト戦略

### Frontend テスト

**Unit Tests** (Vitest):
- EditorService の文字数カウント
- ParserService のルビパース
- Utility 関数

**Component Tests** (React Testing Library):
- Editor コンポーネントの入力動作
- StatusBar の表示更新
- MetadataPanel の編集

### Backend テスト

**Unit Tests** (cargo test):
- DocumentService の CRUD 操作
- IntegrityService のハッシュ検証
- ParserService のルビパース

**Integration Tests**:
- 実ファイルシステムを使用
- トランザクション処理の検証
- エラーハンドリングの検証

### E2E テスト

**Tauri Test** (将来):
- ファイル作成→保存→再読み込み
- 自動保存の動作確認
- クロスプラットフォーム動作確認

## 参考資料

### 公式ドキュメント
- [Tauri Documentation](https://tauri.app/v1/guides/)
- [React Documentation](https://react.dev/)
- [Rust Book](https://doc.rust-lang.org/book/)
- [CSS Writing Modes](https://www.w3.org/TR/css-writing-modes-3/)

### ベストプラクティス
- [Tauri Best Practices](https://tauri.app/v1/guides/development/security)
- [React Performance Optimization](https://react.dev/learn/render-and-commit)
- [Rust Error Handling](https://doc.rust-lang.org/book/ch09-00-error-handling.html)

### コミュニティ
- Tauri Discord
- Rust Users Forum
- React Japan Community

## 今後の調査項目（Phase 2以降）

- 大容量ファイル（1MB超）対応: 仮想スクロール、ストリーム処理
- マルチファイルタブ編集: 状態管理の拡張
- リアルタイムプレビュー: WebView内でのルビレンダリング
- アクセシビリティ: スクリーンリーダー対応
