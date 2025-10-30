# Tasks: エディタコア機能

**Input**: Design documents from `/specs/001-editor-core/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is mandatory per Constitution Principle VIII. Tests MUST be written before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5, US6)
- Include exact file paths in descriptions

## Path Conventions

Tauri desktop app structure:

- **Backend**: `src-tauri/src/` (Rust)
- **Frontend**: `src/` (React + TypeScript)
- **Tests**: `tests/` (unit, integration, component)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Create Docker development environment with docker-compose.yml in project root
- [x] T002 Create Dockerfile.frontend for React development container in project root
- [x] T003 Create Dockerfile.backend for Rust development container in project root
- [ ] T004 [P] Initialize package.json with dependencies (React, Tauri API, DOMPurify, Vitest) in project root
- [ ] T005 [P] Initialize Cargo.toml with dependencies (Tauri, serde, tokio, regex, sha2, chrono, tempfile) in src-tauri/
- [ ] T006 [P] Create tsconfig.json with strict mode enabled in project root
- [ ] T007 [P] Create vite.config.ts with React plugin in project root
- [ ] T008 [P] Configure ESLint and Prettier for Japanese comments in project root

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend Foundation

- [ ] T009 [P] Create src-tauri/src/models/error.rs with MeddleError enum and ApiError struct
- [ ] T010 [P] Create src-tauri/src/models/metadata.rs with Metadata struct and validation
- [ ] T011 [P] Create src-tauri/src/models/document.rs with Document and Decoration structs
- [ ] T012 [P] Create src-tauri/src/models/mod.rs to export all model types
- [ ] T013 [P] Create src-tauri/src/utils/hash.rs with SHA256 hashing functions
- [ ] T014 [P] Create src-tauri/src/utils/serializer.rs for JSON serialization helpers
- [ ] T015 [P] Create src-tauri/src/utils/mod.rs to export utilities
- [ ] T016 Create src-tauri/src/services/integrity_service.rs with hash calculation and verification
- [ ] T017 [P] Create src-tauri/src/services/file_service.rs with read/write/permissions methods
- [ ] T018 [P] Create src-tauri/src/services/metadata_service.rs for metadata CRUD operations
- [ ] T019 Create src-tauri/src/services/parser_service.rs for Aozora Bunko format parsing
- [ ] T020 Create src-tauri/src/services/document_service.rs orchestrating all services
- [ ] T021 [P] Create src-tauri/src/services/mod.rs to export all services
- [ ] T022 Create src-tauri/src/state.rs with AppState struct
- [ ] T023 [P] Create src-tauri/src/commands/mod.rs for command exports

### Frontend Foundation

- [ ] T024 [P] Create src/types/document.ts with Document, Metadata, Decoration interfaces
- [ ] T025 [P] Create src/types/errors.ts with ApiError and ErrorCode types
- [ ] T026 [P] Create src/types/commands.ts with TauriCommands interface
- [ ] T027 Create src/services/tauri_bridge.ts with TauriBridge class and error handling
- [ ] T028 [P] Create src/services/editor_service.ts with text manipulation utilities
- [ ] T029 [P] Create src/services/parser_service.ts for client-side parsing
- [ ] T030 Create src/contexts/AppContext.tsx with dialog management
- [ ] T031 [P] Create src/styles/global.css with base styles
- [ ] T032 [P] Create src/styles/editor.css with horizontal/vertical writing modes
- [ ] T033 [P] Create src/styles/vertical_text.css for ruby notation in vertical mode
- [ ] T034 [P] Create src/styles/components.css for UI components
- [ ] T035 [P] Create src/styles/theme.css for color scheme

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - テキスト入力と基本編集 (Priority: P1) 🎯 MVP

**Goal**: ユーザーが新規ドキュメントを作成し、日本語テキストを入力・編集できる

**Independent Test**: 新規ドキュメントを開き、日本語テキストを入力し、文字が正しく表示される

### Tests for User Story 1 (TDD必須)

> **NOTE: これらのテストを先に書き、FAILすることを確認してから実装を開始**

- [ ] T036 [P] [US1] Backend: Metadata構造体のユニットテストを tests/backend/unit/test_metadata.rs に作成
- [ ] T037 [P] [US1] Backend: Document構造体のユニットテストを tests/backend/unit/test_document.rs に作成
- [ ] T038 [P] [US1] Backend: create_document コマンドのテストを tests/backend/unit/test_commands.rs に作成
- [ ] T039 [P] [US1] Frontend: EditorService.countCharacters() のテストを tests/frontend/unit/editor_service.test.ts に作成
- [ ] T040 [P] [US1] Frontend: EditorService.countLines() のテストを tests/frontend/unit/editor_service.test.ts に作成
- [ ] T041 [P] [US1] Frontend: useEditor フックのテストを tests/frontend/unit/useEditor.test.ts に作成
- [ ] T042 [P] [US1] Frontend: Editor コンポーネントのテストを tests/frontend/component/Editor.test.tsx に作成

### Implementation for User Story 1

- [ ] T043 [US1] Backend: Metadata::new() メソッドを src-tauri/src/models/metadata.rs に実装（テストがパスすることを確認）
- [ ] T044 [US1] Backend: Document::new() メソッドを src-tauri/src/models/document.rs に実装（テストがパスすることを確認）
- [ ] T045 [US1] Backend: create_document コマンドを src-tauri/src/commands/document_commands.rs に実装（テストがパスすることを確認）
- [ ] T046 [US1] Backend: main.rs にコマンドを登録し AppState を初期化
- [ ] T047 [US1] Frontend: EditorService.countCharacters() を src/services/editor_service.ts に実装（テストがパスすることを確認）
- [ ] T048 [US1] Frontend: EditorService.countLines() を src/services/editor_service.ts に実装（テストがパスすることを確認）
- [ ] T049 [US1] Frontend: useEditor フックを src/hooks/useEditor.ts に実装（カーソル管理、キーボードイベント）
- [ ] T050 [US1] Frontend: Editor コンポーネントを src/components/Editor.tsx に実装（テキストエリア、IME対応）
- [ ] T051 [US1] Frontend: Toolbar コンポーネントを src/components/Toolbar.tsx に実装（新規作成ボタン）
- [ ] T052 [US1] Frontend: StatusBar コンポーネントを src/components/StatusBar.tsx に実装（文字数・行数表示）
- [ ] T053 [US1] Frontend: App.tsx を更新して Editor, Toolbar, StatusBar を統合
- [ ] T054 [US1] 統合テスト: 新規ドキュメント作成→テキスト入力→文字数表示の動作確認

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - ファイルの保存と読み込み (Priority: P1) 🎯 MVP

**Goal**: ユーザーが作成したテキストをファイルとして保存し、後で再度開いて編集を継続できる

**Independent Test**: ファイルを保存し、アプリを再起動後に同じファイルを開き、内容が保持されている

### Tests for User Story 2 (TDD必須)

- [ ] T055 [P] [US2] Backend: IntegrityService.calculate_hash() のテストを tests/backend/unit/test_integrity_service.rs に作成
- [ ] T056 [P] [US2] Backend: IntegrityService.verify() のテストを tests/backend/unit/test_integrity_service.rs に作成
- [ ] T057 [P] [US2] Backend: FileService.read_content() のテストを tests/backend/unit/test_file_service.rs に作成
- [ ] T058 [P] [US2] Backend: FileService.write_content() のテストを tests/backend/unit/test_file_service.rs に作成
- [ ] T059 [P] [US2] Backend: FileService.swap_directories() トランザクションテストを tests/backend/integration/test_transactional_save.rs に作成
- [ ] T060 [P] [US2] Backend: DocumentService.save_document() のテストを tests/backend/unit/test_document_service.rs に作成
- [ ] T061 [P] [US2] Backend: DocumentService.load_document() のテストを tests/backend/unit/test_document_service.rs に作成
- [ ] T062 [P] [US2] Backend: save_document と open_document コマンドのテストを tests/backend/unit/test_commands.rs に追加
- [ ] T063 [P] [US2] Frontend: useDocument.saveDocument() のテストを tests/frontend/unit/useDocument.test.ts に作成
- [ ] T064 [P] [US2] Frontend: useDocument.openDocument() のテストを tests/frontend/unit/useDocument.test.ts に作成

### Implementation for User Story 2

- [ ] T065 [US2] Backend: IntegrityService.calculate_hash() を src-tauri/src/services/integrity_service.rs に実装
- [ ] T066 [US2] Backend: IntegrityService.verify() を src-tauri/src/services/integrity_service.rs に実装
- [ ] T067 [US2] Backend: FileService.read_content() を src-tauri/src/services/file_service.rs に実装
- [ ] T068 [US2] Backend: FileService.write_content() を src-tauri/src/services/file_service.rs に実装
- [ ] T069 [US2] Backend: FileService.create_temp_dir() を src-tauri/src/services/file_service.rs に実装
- [ ] T070 [US2] Backend: FileService.swap_directories() トランザクション処理を src-tauri/src/services/file_service.rs に実装
- [ ] T071 [US2] Backend: FileService.verify_write_permissions() をsrc-tauri/src/services/file_service.rs に実装
- [ ] T072 [US2] Backend: MetadataService.read_metadata() を src-tauri/src/services/metadata_service.rs に実装
- [ ] T073 [US2] Backend: MetadataService.write_metadata() を src-tauri/src/services/metadata_service.rs に実装
- [ ] T074 [US2] Backend: DocumentService.save_document() を src-tauri/src/services/document_service.rs に実装（トランザクション使用）
- [ ] T075 [US2] Backend: DocumentService.load_document() を src-tauri/src/services/document_service.rs に実装（整合性検証）
- [ ] T076 [US2] Backend: save_document コマンドを src-tauri/src/commands/document_commands.rs に実装
- [ ] T077 [US2] Backend: open_document コマンドを src-tauri/src/commands/document_commands.rs に実装
- [ ] T078 [US2] Frontend: useDocument フックを src/hooks/useDocument.ts に実装（saveDocument, openDocument メソッド）
- [ ] T079 [US2] Frontend: Toolbar に保存・開くボタンを src/components/Toolbar.tsx に追加
- [ ] T080 [US2] Frontend: ErrorDialog コンポーネントを src/components/Dialog/ErrorDialog.tsx に実装
- [ ] T081 [US2] Frontend: WarningDialog コンポーネントを src/components/Dialog/WarningDialog.tsx に実装
- [ ] T082 [US2] Frontend: App.tsx でエラーハンドリングとダイアログ表示を統合
- [ ] T083 [US2] 統合テスト: ファイル保存→再読み込み→内容保持の動作確認
- [ ] T084 [US2] 統合テスト: 外部編集検知→IntegrityMismatchエラー→警告表示の動作確認

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - 自動保存 (Priority: P2)

**Goal**: ユーザーがテキストを編集中、2秒間の入力停止後に自動的にファイルが保存される

**Independent Test**: テキストを入力後2秒待機し、ステータスバーの表示が「自動保存中...」→「保存完了」に変わる

### Tests for User Story 3 (TDD必須)

- [ ] T085 [P] [US3] Frontend: useDocument の自動保存 debounce ロジックのテストを tests/frontend/unit/useDocument.test.ts に追加（jest.useFakeTimers使用）
- [ ] T086 [P] [US3] Frontend: StatusBar の自動保存メッセージ表示テストを tests/frontend/component/StatusBar.test.tsx に作成

### Implementation for User Story 3

- [ ] T087 [US3] Frontend: useDocument に 2秒 debounce 自動保存ロジックを src/hooks/useDocument.ts に実装（useEffect + useRef）
- [ ] T088 [US3] Frontend: StatusBar に自動保存状態表示を src/components/StatusBar.tsx に追加（「自動保存中...」「保存完了」）
- [ ] T089 [US3] 統合テスト: テキスト編集→2秒待機→自動保存実行→ステータス更新の動作確認

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - 縦書き・横書き切り替え (Priority: P2)

**Goal**: ユーザーがボタン一つで縦書きと横書きを切り替えられる

**Independent Test**: ステータスバーの切り替えボタンをクリックし、テキストの表示方向が変わる

### Tests for User Story 4 (TDD必須)

- [ ] T090 [P] [US4] Frontend: 縦書き切り替え状態管理のテストを tests/frontend/unit/useEditor.test.ts に追加
- [ ] T091 [P] [US4] Frontend: StatusBar の切り替えボタンテストを tests/frontend/component/StatusBar.test.tsx に追加
- [ ] T092 [P] [US4] Frontend: Editor の writing-mode CSS クラス変更テストを tests/frontend/component/Editor.test.tsx に追加

### Implementation for User Story 4

- [ ] T093 [US4] Frontend: 縦書き状態管理を App.tsx に追加（useState）
- [ ] T094 [US4] Frontend: StatusBar に縦書き切り替えボタンを src/components/StatusBar.tsx に追加（↕/↔アイコン）
- [ ] T095 [US4] Frontend: Editor の CSS クラスを src/components/Editor.tsx で動的切り替え（vertical/horizontal）
- [ ] T096 [US4] Frontend: vertical_text.css の縦書きスタイルを src/styles/vertical_text.css で調整（IME位置、ルビ表示）
- [ ] T097 [US4] 統合テスト: 横書き→縦書き切り替え→テキスト表示方向変化の動作確認
- [ ] T098 [US4] 統合テスト: 縦書きモードでの日本語IME入力動作確認（Windows/macOS/Linux）

**Checkpoint**: At this point, User Stories 1-4 should all work independently

---

## Phase 7: User Story 5 - 青空文庫形式のルビ表示 (Priority: P3)

**Goal**: ユーザーが青空文庫形式のルビ記法を入力すると、プレビューでルビが正しく表示される

**Independent Test**: `漢字《かんじ》`と入力し、プレビュー表示でルビが正しく表示される

### Tests for User Story 5 (TDD必須)

- [ ] T099 [P] [US5] Backend: ParserService.parse_ruby() の正規表現テストを tests/backend/unit/test_parser_service.rs に作成
- [ ] T100 [P] [US5] Backend: Document.parse_content() のテストを tests/backend/unit/test_document.rs に追加
- [ ] T101 [P] [US5] Frontend: parser_service.highlightRuby() のテストを tests/frontend/unit/parser_service.test.ts に作成

### Implementation for User Story 5

- [ ] T102 [US5] Backend: ParserService.parse_ruby() を src-tauri/src/services/parser_service.rs に実装（正規表現で青空文庫形式パース）
- [ ] T103 [US5] Backend: Document.parse_content() を src-tauri/src/models/document.rs に実装（decorations配列に格納）
- [ ] T104 [US5] Backend: DocumentService.load_document() でparse_content()を呼び出し
- [ ] T105 [US5] Frontend: parser_service.highlightRuby() を src/services/parser_service.ts に実装（HTML <ruby>タグ生成）
- [ ] T106 [US5] Frontend: プレビューモード切り替えボタンを Toolbar に src/components/Toolbar.tsx 追加
- [ ] T107 [US5] Frontend: プレビュー表示コンポーネントを src/components/PreviewPane.tsx に実装（highlightRuby使用）
- [ ] T108 [US5] Frontend: App.tsx でエディタとプレビューの切り替えを統合
- [ ] T109 [US5] 統合テスト: ルビ記法入力→プレビュー表示→ルビレンダリング確認
- [ ] T110 [US5] 統合テスト: 縦書きモードでのルビ表示確認

**Checkpoint**: At this point, User Stories 1-5 should all work independently

---

## Phase 8: User Story 6 - メタデータ編集 (Priority: P3)

**Goal**: ユーザーがドキュメントのタイトル、著者名などのメタデータを編集できる

**Independent Test**: サイドバーのメタデータパネルでタイトルを変更し、保存後に再度開いて変更が保持されている

### Tests for User Story 6 (TDD必須)

- [ ] T111 [P] [US6] Backend: update_metadata コマンドのテストを tests/backend/unit/test_commands.rs に追加
- [ ] T112 [P] [US6] Backend: get_metadata コマンドのテストを tests/backend/unit/test_commands.rs に追加
- [ ] T113 [P] [US6] Frontend: useDocument.updateMetadata() のテストを tests/frontend/unit/useDocument.test.ts に追加
- [ ] T114 [P] [US6] Frontend: MetadataPanel コンポーネントのテストを tests/frontend/component/MetadataPanel.test.tsx に作成

### Implementation for User Story 6

- [ ] T115 [US6] Backend: DocumentService.update_metadata() を src-tauri/src/services/document_service.rs に実装
- [ ] T116 [US6] Backend: get_metadata コマンドを src-tauri/src/commands/metadata_commands.rs に実装
- [ ] T117 [US6] Backend: update_metadata コマンドを src-tauri/src/commands/metadata_commands.rs に実装
- [ ] T118 [US6] Frontend: useDocument.updateMetadata() を src/hooks/useDocument.ts に実装
- [ ] T119 [US6] Frontend: MetadataPanel コンポーネントを src/components/MetadataPanel.tsx に実装（タイトル、著者編集）
- [ ] T120 [US6] Frontend: StatusBar に文字数カウント表示を src/components/StatusBar.tsx に追加（ルビ除外）
- [ ] T121 [US6] Frontend: App.tsx でサイドバーに MetadataPanel を統合
- [ ] T122 [US6] 統合テスト: メタデータ編集→保存→再読み込み→変更保持確認

**Checkpoint**: All user stories should now be independently functional

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T123 [P] Docker環境でのビルド・実行テストを docker-compose.yml で確認
- [ ] T124 [P] README.md に開発環境セットアップ手順（Docker使用）を追加
- [ ] T125 [P] エラーメッセージの日本語化を全コンポーネントで確認
- [ ] T126 [P] キーボードショートカット（Ctrl+S, Ctrl+O, Ctrl+N）の動作確認
- [ ] T127 [P] Windows での日本語IME動作テスト（MS-IME, Google日本語入力）
- [ ] T128 [P] macOS での日本語IME動作テスト
- [ ] T129 [P] Linux での日本語IME動作テスト（iBus, Fcitx）
- [ ] T130 [P] XSS対策: DOMPurify でのコンテンツサニタイズ確認
- [ ] T131 [P] パストラバーサル対策: ファイルパス検証の確認
- [ ] T132 [P] パフォーマンスベンチマーク: 1MBファイル読み込み時間測定（目標2秒以内）
- [ ] T133 [P] パフォーマンスベンチマーク: ファイル保存時間測定（目標1秒以内）
- [ ] T134 [P] パフォーマンスベンチマーク: UI応答時間測定（目標100ms以内）
- [ ] T135 Code cleanup and refactoring across all modules
- [ ] T136 quickstart.md の手順を実際に実行して検証

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-8)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (US1 → US2 → US3 → US4 → US5 → US6)
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational - No dependencies on other stories
- **User Story 3 (P2)**: Depends on US2 (requires save functionality)
- **User Story 4 (P2)**: Can start after Foundational - No dependencies on other stories
- **User Story 5 (P3)**: Can start after Foundational - No dependencies on other stories
- **User Story 6 (P3)**: Depends on US2 (requires save functionality)

### Within Each User Story

- Tests MUST be written and FAIL before implementation (TDD mandatory)
- Backend models before services
- Backend services before commands
- Frontend types before services
- Frontend services before hooks
- Frontend hooks before components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes: US1, US2, US4, US5 can start in parallel
- US3 and US6 depend on US2 completion
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together (TDD):
Task: "Backend: Metadata構造体のユニットテストを tests/backend/unit/test_metadata.rs に作成"
Task: "Backend: Document構造体のユニットテストを tests/backend/unit/test_document.rs に作成"
Task: "Frontend: EditorService.countCharacters() のテストを tests/frontend/unit/editor_service.test.ts に作成"
```

---

## Implementation Strategy

### MVP First (User Story 1 + 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (テキスト入力と基本編集)
4. Complete Phase 4: User Story 2 (ファイルの保存と読み込み)
5. **STOP and VALIDATE**: Test US1 and US2 independently
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (基本エディタ機能!)
3. Add User Story 2 → Test independently → Deploy/Demo (永続化対応!)
4. Add User Story 3 → Test independently → Deploy/Demo (自動保存!)
5. Add User Story 4 → Test independently → Deploy/Demo (縦書き対応!)
6. Add User Story 5 → Test independently → Deploy/Demo (ルビ表示!)
7. Add User Story 6 → Test independently → Deploy/Demo (メタデータ管理!)
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 4
3. After US2 completes:
   - Developer D: User Story 3 (depends on US2)
   - Developer E: User Story 6 (depends on US2)
4. Developer F: User Story 5 (can start anytime after Foundational)
5. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- **TDD is mandatory**: Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- **Japanese comments**: All code comments MUST be in Japanese per Constitution
- **Docker first**: Always use `docker compose up` to start development environment
