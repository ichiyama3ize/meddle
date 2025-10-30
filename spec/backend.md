# Meddle - バックエンド設計書（Rust)

**バージョン：** 0.1 Draft
**作成日：** 2025-10-28
**ステータス：** 設計フェーズ
**更新：** 検証レポートのフィードバック反映

---

## 1. ディレクトリ構造

```
src-tauri/src/
├── main.rs                          # エントリーポイント
├── commands/
│   ├── document_commands.rs         # ドキュメント操作（open, save, create）
│   ├── metadata_commands.rs         # メタデータ操作
│   └── mod.rs                       # モジュール定義
├── models/
│   ├── document.rs                  # Document構造体
│   ├── metadata.rs                  # Metadata構造体
│   ├── error.rs                     # エラー型定義
│   ├── decorations.rs               # 装飾情報（将来用）
│   └── mod.rs                       # モジュール定義
├── services/
│   ├── document_service.rs          # ドキュメント管理ロジック
│   ├── file_service.rs              # ファイルI/O実装
│   ├── metadata_service.rs          # メタデータ管理
│   ├── parser_service.rs            # 青空形式パーサー
│   ├── integrity_service.rs         # ファイル整合性管理
│   └── mod.rs                       # モジュール定義
├── utils/
│   ├── error_handler.rs             # エラー処理ユーティリティ
│   ├── serializer.rs                # JSON シリアライズ
│   ├── hash.rs                      # ハッシュ関数
│   ├── logger.rs                    # ロギング
│   └── mod.rs                       # モジュール定義
├── state.rs                         # AppState定義
└── lib.rs                           # ライブラリエントリー
```

---

## 2. モデル層（models/）

### 2.1 error.rs【改善：型付きレスポンス】

```rust
// models/error.rs
use serde::{Deserialize, Serialize};
use std::io;
use std::fmt::{self, Display, Formatter};

/// 【改善】フロント側で受け取る型付きエラーレスポンス
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiError {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

#[derive(Debug)]
pub enum MeddleError {
    FileNotFound(String),
    InvalidFormat(String),
    IntegrityMismatch { expected: String, actual: String },
    SerializationError(String),
    IoError(io::Error),
    PermissionDenied(String),
    ParseError(String),
}

impl Display for MeddleError {
    fn fmt(&self, f: &mut Formatter) -> fmt::Result {
        match self {
            Self::FileNotFound(path) => {
                write!(f, "ファイルが見つかりません: {}", path)
            }
            Self::InvalidFormat(msg) => {
                write!(f, "ファイル形式が無効です: {}", msg)
            }
            Self::IntegrityMismatch { expected, actual } => {
                write!(
                    f,
                    "ファイル整合性エラー。期待値: {}、実際: {}",
                    expected, actual
                )
            }
            Self::SerializationError(msg) => {
                write!(f, "シリアライズエラー: {}", msg)
            }
            Self::IoError(e) => write!(f, "I/Oエラー: {}", e),
            Self::PermissionDenied(path) => {
                write!(f, "権限がありません: {}", path)
            }
            Self::ParseError(msg) => {
                write!(f, "パースエラー: {}", msg)
            }
        }
    }
}

impl From<io::Error> for MeddleError {
    fn from(err: io::Error) -> Self {
        MeddleError::IoError(err)
    }
}

impl From<serde_json::Error> for MeddleError {
    fn from(err: serde_json::Error) -> Self {
        MeddleError::SerializationError(err.to_string())
    }
}

impl MeddleError {
    /// 【改善】エラーコードを取得（フロント側での処理用）
    pub fn code(&self) -> &'static str {
        match self {
            Self::FileNotFound(_) => "NOT_FOUND",
            Self::InvalidFormat(_) => "INVALID_FORMAT",
            Self::IntegrityMismatch { .. } => "INTEGRITY_MISMATCH",
            Self::SerializationError(_) => "SERIALIZATION_ERROR",
            Self::IoError(_) => "IO_ERROR",
            Self::PermissionDenied(_) => "PERMISSION_DENIED",
            Self::ParseError(_) => "PARSE_ERROR",
        }
    }

    /// 【改善】ApiError に変換
    pub fn to_api_error(self) -> ApiError {
        ApiError {
            code: self.code().to_string(),
            message: self.to_string(),
            detail: None,
        }
    }
}

pub type Result<T> = std::result::Result<T, MeddleError>;
```

### 2.2 Document構造体

```rust
// models/document.rs
use crate::models::Metadata;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Document {
    pub metadata: Metadata,
    pub content: String,                    // 青空形式のテキスト
    #[serde(skip)]
    pub decorations: Vec<Decoration>,       // 内部表現（メモリ上、シリアライズしない）
}

impl Document {
    /// ドキュメントを作成
    pub fn new(metadata: Metadata, content: String) -> Self {
        Self {
            metadata,
            content,
            decorations: Vec::new(),
        }
    }

    /// 青空形式をパースして装飾情報を抽出
    pub fn parse_content(&mut self) -> Result<(), String> {
        // ParserService に委譲
        Ok(())
    }

    /// 文字数をカウント（ルビは除外）
    pub fn character_count(&self) -> usize {
        // ルビ《》を除いた文字数をカウント
        self.content.len()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Decoration {
    pub decoration_type: String,
    pub start: usize,
    pub end: usize,
    pub text: String,
}
```

### 2.3 Metadata構造体

```rust
// models/metadata.rs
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
    /// メタデータを作成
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

    /// 更新日時を現在時刻に更新
    pub fn update_timestamp(&mut self) {
        self.updated_at = Utc::now();
    }

    /// コンテンツハッシュを更新
    pub fn set_content_hash(&mut self, hash: String) {
        self.content_hash = hash;
    }
}
```

---

## 3. サービス層（services/）【改善版】

### 3.1 FileService【改善：権限チェック + 非同期準備】

```rust
// services/file_service.rs
use crate::models::Result;
use std::fs;
use std::path::{Path, PathBuf};

pub struct FileService;

impl FileService {
    pub fn new() -> Self {
        Self
    }

    /// 【改善】ディレクトリが存在するか、書き込み権限があるか確認
    pub fn verify_write_permissions(path: &Path) -> Result<()> {
        // ディレクトリの親が存在するか確認
        if let Some(parent) = path.parent() {
            if !parent.exists() {
                fs::create_dir_all(parent)?;
            }
        }

        // 親ディレクトリに書き込み権限があるか確認
        if let Ok(metadata) = path.metadata() {
            if metadata.permissions().readonly() {
                return Err(MeddleError::PermissionDenied(
                    path.to_string_lossy().to_string(),
                ));
            }
        }

        Ok(())
    }

    /// コンテンツを読み込む
    pub fn read_content(&self, path: &Path) -> Result<String> {
        let content_path = self.get_content_path(path);
        fs::read_to_string(&content_path)
            .map_err(|_| MeddleError::FileNotFound(content_path.to_string_lossy().to_string()))
    }

    /// コンテンツを書き込む
    pub fn write_content(&self, content: &str, path: &Path) -> Result<()> {
        let content_path = self.get_content_path(path);
        fs::write(&content_path, content)?;
        Ok(())
    }

    /// 一時ディレクトリを作成
    pub fn create_temp_dir(&self) -> Result<PathBuf> {
        let temp_dir = tempfile::tempdir()
            .map_err(|e| MeddleError::IoError(e))?
            .path()
            .to_path_buf();
        Ok(temp_dir)
    }

    /// 【改善】ディレクトリを入れ替える（トランザクション）
    pub fn swap_directories(&self, src: &Path, dst: &Path) -> Result<()> {
        // src が完全に書き込まれたことを確認
        // dst を src で置き換え（アトミック操作）

        // 既存の dst がある場合はバックアップ
        let backup_dir = format!("{}.backup", dst.display());
        if dst.exists() {
            fs::rename(dst, &backup_dir)?;
        }

        // src を dst に移動
        match fs::rename(src, dst) {
            Ok(()) => {
                // バックアップを削除
                if Path::new(&backup_dir).exists() {
                    fs::remove_dir_all(&backup_dir)?;
                }
                Ok(())
            }
            Err(e) => {
                // 失敗時はバックアップから復元
                if Path::new(&backup_dir).exists() {
                    fs::rename(&backup_dir, dst)?;
                }
                Err(MeddleError::IoError(e))
            }
        }
    }

    fn get_content_path(&self, path: &Path) -> PathBuf {
        path.join("content.txt")
    }
}
```

### 3.2 IntegrityService

```rust
// services/integrity_service.rs
use crate::models::{MeddleError, Metadata, Result};
use sha2::{Sha256, Digest};

pub struct IntegrityService;

impl IntegrityService {
    pub fn new() -> Self {
        Self
    }

    /// コンテンツのハッシュを計算
    pub fn calculate_hash(&self, content: &str) -> Result<String> {
        let mut hasher = Sha256::new();
        hasher.update(content.as_bytes());
        Ok(format!("{:x}", hasher.finalize()))
    }

    /// 整合性をチェック
    pub fn verify(&self, metadata: &Metadata, content: &str) -> Result<()> {
        let actual_hash = self.calculate_hash(content)?;

        if metadata.content_hash != actual_hash {
            return Err(MeddleError::IntegrityMismatch {
                expected: metadata.content_hash.clone(),
                actual: actual_hash,
            });
        }

        Ok(())
    }
}
```

### 3.3 DocumentService

```rust
// services/document_service.rs
use crate::models::{Document, Metadata, Result};
use std::path::Path;

pub struct DocumentService {
    file_service: FileService,
    metadata_service: MetadataService,
    parser_service: ParserService,
    integrity_service: IntegrityService,
}

impl DocumentService {
    pub fn new() -> Self {
        Self {
            file_service: FileService::new(),
            metadata_service: MetadataService::new(),
            parser_service: ParserService::new(),
            integrity_service: IntegrityService::new(),
        }
    }

    /// ドキュメントを読み込む
    pub fn load_document(&self, path: &Path) -> Result<Document> {
        // Step 1: メタデータとコンテンツを読み込む
        let metadata = self.metadata_service.read_metadata(path)?;
        let content = self.file_service.read_content(path)?;

        // Step 2: 整合性チェック
        self.integrity_service.verify(&metadata, &content)?;

        // Step 3: ドキュメントを作成
        let mut doc = Document::new(metadata, content);

        // Step 4: コンテンツをパース
        doc.parse_content()?;

        Ok(doc)
    }

    /// ドキュメントを保存
    pub fn save_document(&self, document: &Document, path: &Path) -> Result<()> {
        // 【改善】権限確認
        FileService::verify_write_permissions(path)?;

        // Step 1: コンテンツのハッシュを計算
        let content_hash = self.integrity_service.calculate_hash(&document.content)?;

        // Step 2: メタデータを更新
        let mut metadata = document.metadata.clone();
        metadata.update_timestamp();
        metadata.set_content_hash(content_hash);

        // Step 3: 一時ディレクトリに書き込み
        let temp_dir = self.file_service.create_temp_dir()?;
        self.metadata_service.write_metadata(&metadata, &temp_dir)?;
        self.file_service.write_content(&document.content, &temp_dir)?;

        // Step 4: トランザクション実行（置き換え）
        self.file_service.swap_directories(&temp_dir, path)?;

        Ok(())
    }

    /// 新規ドキュメントを作成
    pub fn create_document(&self, metadata: Metadata, path: &Path) -> Result<Document> {
        let document = Document::new(metadata, String::new());
        self.save_document(&document, path)?;
        Ok(document)
    }

    /// メタデータのみ更新
    pub fn update_metadata(&self, path: &Path, metadata: Metadata) -> Result<()> {
        let content = self.file_service.read_content(path)?;
        let content_hash = self.integrity_service.calculate_hash(&content)?;

        let mut new_metadata = metadata;
        new_metadata.update_timestamp();
        new_metadata.set_content_hash(content_hash);

        self.metadata_service.write_metadata(&new_metadata, path)
    }
}
```

---

## 4. コマンド層（commands/）【改善版】

### 4.1 document_commands.rs【改善：型付きエラー】

```rust
// commands/document_commands.rs
use crate::models::{Document, Metadata, Result, ApiError};
use crate::state::AppState;
use tauri::State;
use std::path::Path;

/// 【改善】Result に ApiError を使用
#[tauri::command]
pub async fn open_document(
    path: String,
    state: State<'_, AppState>,
) -> Result<Document, ApiError> {
    state
        .document_service
        .load_document(Path::new(&path))
        .map_err(|e| e.to_api_error())
}

#[tauri::command]
pub async fn save_document(
    document: Document,
    path: String,
    state: State<'_, AppState>,
) -> Result<(), ApiError> {
    state
        .document_service
        .save_document(&document, Path::new(&path))
        .map_err(|e| e.to_api_error())
}

#[tauri::command]
pub async fn create_document(
    title: String,
    author: String,
    path: String,
    state: State<'_, AppState>,
) -> Result<Document, ApiError> {
    let metadata = Metadata::new(title, author);
    state
        .document_service
        .create_document(metadata, Path::new(&path))
        .map_err(|e| e.to_api_error())
}
```

### 4.2 metadata_commands.rs

```rust
// commands/metadata_commands.rs
use crate::models::{Metadata, Result, ApiError};
use crate::state::AppState;
use tauri::State;
use std::path::Path;

#[tauri::command]
pub async fn get_metadata(
    path: String,
    state: State<'_, AppState>,
) -> Result<Metadata, ApiError> {
    state
        .metadata_service
        .read_metadata(Path::new(&path))
        .map_err(|e| e.to_api_error())
}

#[tauri::command]
pub async fn update_metadata(
    path: String,
    metadata: Metadata,
    state: State<'_, AppState>,
) -> Result<(), ApiError> {
    state
        .document_service
        .update_metadata(Path::new(&path), metadata)
        .map_err(|e| e.to_api_error())
}
```

---

## 5. 状態管理（state.rs）

```rust
// state.rs
use crate::services::{DocumentService, MetadataService};

pub struct AppState {
    pub document_service: DocumentService,
    pub metadata_service: MetadataService,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            document_service: DocumentService::new(),
            metadata_service: MetadataService::new(),
        }
    }
}
```

---

## 6. エントリーポイント（main.rs）【改善版】

```rust
// src-tauri/src/main.rs
mod commands;
mod models;
mod services;
mod state;
mod utils;

use commands::{create_document, open_document, save_document, get_metadata, update_metadata};
use state::AppState;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            open_document,
            create_document,
            save_document,
            get_metadata,
            update_metadata,
        ])
        .setup(|app| {
            let app_state = AppState::new();
            app.manage(app_state);

            // 【改善】ログ初期化
            #[cfg(debug_assertions)]
            {
                println!("Meddle v0.1.0 - Debug Mode");
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

---

## 7. Cargo.toml 依存関係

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
log = "0.4"
env_logger = "0.11"
thiserror = "1.0"  # 【追加】エラー型の簡素化（将来用）

[profile.release]
opt-level = 3
lto = true
```

---

## 8. 実装ガイドライン【改善版】

### 8.1 【改善】型付きエラーハンドリング

Tauri コマンドは必ず ApiError を返してください：

```rust
#[tauri::command]
pub async fn my_command() -> Result<String, ApiError> {
    some_operation()
        .map_err(|e| e.to_api_error())
}
```

### 8.2 【改善】ファイル操作の安全性

保存時の権限チェック：

```rust
// 保存前に権限を確認
FileService::verify_write_permissions(path)?;
```

### 8.3 パフォーマンス最適化（v0.2向け）

大規模ファイル対応時は以下を検討：

```rust
// 【将来実装】非同期ファイルI/O
use tokio::task;

pub async fn read_content_async(&self, path: &Path) -> Result<String> {
    let path = path.to_path_buf();
    task::spawn_blocking(move || {
        std::fs::read_to_string(&path)
            .map_err(|_| MeddleError::FileNotFound(path.to_string_lossy().to_string()))
    })
    .await
    .map_err(|_| MeddleError::IoError(io::Error::new(
        io::ErrorKind::Other,
        "Blocking task failed"
    )))?
}
```

### 8.4 テスト方針

#### ユニットテスト

- 各 Service の単体テスト
- エラーハンドリング

#### 統合テスト

- DocumentService の read/write フロー
- 整合性チェック

#### E2E テスト

- 実際のファイルシステムを使用
- Windows/macOS/Linux での動作確認

---

## 9. セキュリティ考慮

### 9.1 ファイルパス検証

```rust
// パストラバーサル対策
fn is_safe_path(path: &Path) -> bool {
    path.components().all(|c| {
        matches!(c, std::path::Component::Normal(_))
    })
}
```

### 9.2 ファイルパーミッション

-読み取り/書き込みチェック実装済み

- ディレクトリ作成権限の確認

### 9.3 入力値検証

- ファイルサイズの制限（v0.1：無制限、v0.2で検討）
- 無限ループ対策（正規表現）

---

## 10. 今後の改善（v0.2以降）

### パフォーマンス

- [ ] 非同期ファイルI/O（tokio::task::spawn_blocking）
- [ ] ストリーム処理（大規模ファイル対応）
- [ ] ハッシュ計算の最適化

### 機能拡張

- [ ] ファイルサイズ制限
- [ ] バージョン管理
- [ ] 差分バックアップ

### セキュリティ

- [ ] ファイル暗号化
- [ ] アクセス制御
- [ ] 監査ログ
