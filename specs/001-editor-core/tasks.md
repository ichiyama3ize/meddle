# Tasks: エディタコア機能

**Feature**: 001-editor-core
**Tech Stack**: Electron + TypeScript + React + Node.js
**Input**: Design documents from `/specs/001-editor-core/` (plan.md, spec.md, data-model.md)

**Tests**: TDD is mandatory per Constitution Principle VIII. Tests MUST be written before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5, US6)
- Include exact file paths in descriptions

## Path Conventions

Electron desktop app structure:

- **Main Process (Backend)**: `electron/main/` (Node.js + TypeScript)
- **Renderer Process (Frontend)**: `src/` (React + TypeScript)
- **Tests**: `tests/` (unit, component, integration, e2e)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Create docker-compose.yml for single-service Electron development environment in project root
- [x] T002 Create Dockerfile with Node.js 20 + Electron + xvfb for headless testing in project root
- [x] T003 Create .env.example with environment variables template in project root
- [x] T004 [P] Initialize package.json with dependencies (Electron, React, Vite, TypeScript) in project root
- [x] T005 [P] Add devDependencies (Vitest, Playwright, React Testing Library, ESLint, Prettier) to package.json
- [x] T006 [P] Create tsconfig.json with strict mode enabled for both main and renderer processes in project root
- [x] T007 [P] Create vite.config.ts with Electron plugin and React plugin in project root
- [x] T008 [P] Create electron-builder.yml for Windows/macOS/Linux packaging in project root
- [x] T009 [P] Configure ESLint and Prettier for Japanese comments in project root
- [x] T010 [P] Create .gitignore with Electron-specific patterns in project root

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend Foundation (Main Process)

- [ ] T011 [P] Create electron/main/models/error.ts with MeddleError class and ApiError interface
- [ ] T012 [P] Create electron/main/models/metadata.ts with Metadata interface and validation
- [ ] T013 [P] Create electron/main/models/document.ts with Document and Decoration interfaces
- [ ] T014 [P] Create electron/main/models/index.ts to export all model types
- [ ] T015 [P] Create electron/main/utils/hash.ts with SHA256 hashing functions using Node.js crypto
- [ ] T016 [P] Create electron/main/utils/path.ts with path traversal validation functions
- [ ] T017 [P] Create electron/main/utils/index.ts to export utilities
- [ ] T018 Create electron/main/services/integrity_service.ts with hash calculation and verification methods
- [ ] T019 [P] Create electron/main/services/file_service.ts with read/write/transactional save using fs.promises and fs-extra
- [ ] T020 [P] Create electron/main/services/metadata_service.ts for metadata CRUD operations
- [ ] T021 Create electron/main/services/parser_service.ts for Aozora Bunko format parsing (ruby notation)
- [ ] T022 Create electron/main/services/document_service.ts orchestrating all services
- [ ] T023 [P] Create electron/main/services/index.ts to export all services
- [ ] T024 Create electron/main/state.ts with AppState class for main process state management
- [ ] T025 [P] Create electron/main/ipc/document_handlers.ts with ipcMain.handle for document operations
- [ ] T026 [P] Create electron/main/ipc/metadata_handlers.ts with ipcMain.handle for metadata operations
- [ ] T027 [P] Create electron/main/ipc/index.ts to register all IPC handlers
- [ ] T028 Create electron/main/preload.ts with contextBridge exposing electronAPI (security boundary)
- [ ] T029 Create electron/main/main.ts with BrowserWindow creation, security settings, IPC registration

### Frontend Foundation (Renderer Process)

- [ ] T030 [P] Create src/types/document.ts with Document, Metadata, Decoration interfaces
- [ ] T031 [P] Create src/types/errors.ts with ApiError and ErrorCode types
- [ ] T032 [P] Create src/types/ipc.ts with ElectronAPI type definition matching preload.ts
- [ ] T033 [P] Create src/types/index.ts to export all type definitions
- [ ] T034 Create src/services/electron_bridge.ts with ElectronBridge class wrapping window.electronAPI
- [ ] T035 [P] Create src/services/editor_service.ts with text manipulation utilities (countCharacters, countLines)
- [ ] T036 [P] Create src/services/parser_service.ts for client-side Aozora Bunko parsing (preview)
- [ ] T037 [P] Create src/services/index.ts to export all services
- [ ] T038 Create src/contexts/AppContext.tsx with dialog management and global state
- [ ] T039 [P] Create src/styles/global.css with base styles
- [ ] T040 [P] Create src/styles/editor.css with horizontal/vertical writing modes
- [ ] T041 [P] Create src/styles/vertical_text.css for ruby notation in vertical mode
- [ ] T042 [P] Create src/styles/components.css for UI components
- [ ] T043 [P] Create src/styles/theme.css for color scheme

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - テキスト入力と基本編集 (Priority: P1) 🎯 MVP

**Goal**: ユーザーが新規ドキュメントを作成し、日本語テキストを入力・編集できる

**Independent Test**: 新規ドキュメントを開き、日本語テキストを入力し、文字が正しく表示される

### Tests for User Story 1 (TDD必須)

> **NOTE: これらのテストを先に書き、FAILすることを確認してから実装を開始**

- [ ] T044 [P] [US1] Backend: Metadata interface validation tests in tests/unit/backend/models/metadata.test.ts
- [ ] T045 [P] [US1] Backend: Document interface validation tests in tests/unit/backend/models/document.test.ts
- [ ] T046 [P] [US1] Backend: document:create IPC handler tests in tests/unit/backend/ipc/document_handlers.test.ts
- [ ] T047 [P] [US1] Frontend: EditorService.countCharacters() tests in tests/unit/frontend/services/editor_service.test.ts
- [ ] T048 [P] [US1] Frontend: EditorService.countLines() tests in tests/unit/frontend/services/editor_service.test.ts
- [ ] T049 [P] [US1] Frontend: useEditor hook tests in tests/unit/frontend/hooks/useEditor.test.ts
- [ ] T050 [P] [US1] Frontend: Editor component tests in tests/component/Editor.test.tsx

### Implementation for User Story 1

- [ ] T051 [US1] Backend: Implement Metadata validation in electron/main/models/metadata.ts (ensure tests pass)
- [ ] T052 [US1] Backend: Implement Document creation logic in electron/main/models/document.ts (ensure tests pass)
- [ ] T053 [US1] Backend: Implement document:create IPC handler in electron/main/ipc/document_handlers.ts (ensure tests pass)
- [ ] T054 [US1] Backend: Register document handlers in electron/main/main.ts
- [ ] T055 [US1] Frontend: Implement EditorService.countCharacters() in src/services/editor_service.ts (ensure tests pass)
- [ ] T056 [US1] Frontend: Implement EditorService.countLines() in src/services/editor_service.ts (ensure tests pass)
- [ ] T057 [US1] Frontend: Implement useEditor hook in src/hooks/useEditor.ts with cursor management and keyboard events
- [ ] T058 [US1] Frontend: Implement Editor component in src/components/Editor.tsx with textarea and IME support
- [ ] T059 [US1] Frontend: Implement Toolbar component in src/components/Toolbar.tsx with new document button
- [ ] T060 [US1] Frontend: Implement StatusBar component in src/components/StatusBar.tsx with character/line count
- [ ] T061 [US1] Frontend: Create src/main.tsx as React entry point
- [ ] T062 [US1] Frontend: Create src/App.tsx integrating Editor, Toolbar, StatusBar with AppContext
- [ ] T063 [US1] Integration test: Verify new document creation → text input → character count display in tests/integration/basic_editing.test.ts

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - ファイルの保存と読み込み (Priority: P1) 🎯 MVP

**Goal**: ユーザーが作成したテキストをファイルとして保存し、後で再度開いて編集を継続できる

**Independent Test**: ファイルを保存し、アプリを再起動後に同じファイルを開き、内容が保持されている

### Tests for User Story 2 (TDD必須)

- [ ] T064 [P] [US2] Backend: IntegrityService.calculateHash() tests in tests/unit/backend/services/integrity_service.test.ts
- [ ] T065 [P] [US2] Backend: IntegrityService.verify() tests in tests/unit/backend/services/integrity_service.test.ts
- [ ] T066 [P] [US2] Backend: FileService.readContent() tests in tests/unit/backend/services/file_service.test.ts
- [ ] T067 [P] [US2] Backend: FileService.writeContent() tests in tests/unit/backend/services/file_service.test.ts
- [ ] T068 [P] [US2] Backend: FileService.saveDocumentTransactional() tests with temp dir and atomic rename in tests/unit/backend/services/file_service.test.ts
- [ ] T069 [P] [US2] Backend: DocumentService.saveDocument() tests in tests/unit/backend/services/document_service.test.ts
- [ ] T070 [P] [US2] Backend: DocumentService.loadDocument() with integrity verification tests in tests/unit/backend/services/document_service.test.ts
- [ ] T071 [P] [US2] Backend: document:save and document:open IPC handlers tests in tests/unit/backend/ipc/document_handlers.test.ts
- [ ] T072 [P] [US2] Frontend: useDocument.saveDocument() tests in tests/unit/frontend/hooks/useDocument.test.ts
- [ ] T073 [P] [US2] Frontend: useDocument.openDocument() tests in tests/unit/frontend/hooks/useDocument.test.ts

### Implementation for User Story 2

- [ ] T074 [US2] Backend: Implement IntegrityService.calculateHash() in electron/main/services/integrity_service.ts using Node.js crypto
- [ ] T075 [US2] Backend: Implement IntegrityService.verify() in electron/main/services/integrity_service.ts
- [ ] T076 [US2] Backend: Implement FileService.readContent() with path validation using validatePath() in electron/main/services/file_service.ts
- [ ] T077 [US2] Backend: Implement FileService.writeContent() with path validation using validatePath() in electron/main/services/file_service.ts
- [ ] T078 [US2] Backend: Implement FileService.createTempDir() using fs.mkdtempSync() in electron/main/services/file_service.ts
- [ ] T079 [US2] Backend: Implement FileService.saveDocumentTransactional() with path validation, temp + atomic rename in electron/main/services/file_service.ts
- [ ] T080 [US2] Backend: Implement FileService.verifyWritePermissions() with path validation in electron/main/services/file_service.ts
- [ ] T081 [US2] Backend: Implement MetadataService.readMetadata() in electron/main/services/metadata_service.ts
- [ ] T082 [US2] Backend: Implement MetadataService.writeMetadata() in electron/main/services/metadata_service.ts
- [ ] T083 [US2] Backend: Implement DocumentService.saveDocument() in electron/main/services/document_service.ts with transaction
- [ ] T084 [US2] Backend: Implement DocumentService.loadDocument() with integrity check in electron/main/services/document_service.ts
- [ ] T085 [US2] Backend: Implement document:save IPC handler in electron/main/ipc/document_handlers.ts
- [ ] T086 [US2] Backend: Implement document:open IPC handler in electron/main/ipc/document_handlers.ts
- [ ] T087 [US2] Frontend: Implement useDocument hook in src/hooks/useDocument.ts with saveDocument and openDocument methods
- [ ] T088 [US2] Frontend: Add save and open buttons to Toolbar in src/components/Toolbar.tsx
- [ ] T089 [US2] Frontend: Implement ErrorDialog component in src/components/Dialog/ErrorDialog.tsx
- [ ] T090 [US2] Frontend: Implement WarningDialog component in src/components/Dialog/WarningDialog.tsx
- [ ] T091 [US2] Frontend: Integrate error handling and dialog display in src/App.tsx
- [ ] T092 [US2] Integration test: Verify file save → reload → content persistence in tests/integration/file_operations.test.ts
- [ ] T093 [US2] Integration test: Verify external edit detection → IntegrityMismatch error → warning display in tests/integration/file_operations.test.ts

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - 自動保存 (Priority: P2)

**Goal**: ユーザーがテキストを編集中、2秒間の入力停止後に自動的にファイルが保存される

**Independent Test**: テキストを入力後2秒待機し、ステータスバーの表示が「自動保存中...」→「保存完了」に変わる

### Tests for User Story 3 (TDD必須)

- [ ] T094 [P] [US3] Frontend: useDocument auto-save debounce logic tests with jest.useFakeTimers in tests/unit/frontend/hooks/useDocument.test.ts
- [ ] T095 [P] [US3] Frontend: StatusBar auto-save status display tests in tests/component/StatusBar.test.tsx

### Implementation for User Story 3

- [ ] T096 [US3] Frontend: Implement 2-second debounce auto-save logic in src/hooks/useDocument.ts using useEffect + useRef
- [ ] T097 [US3] Frontend: Add auto-save status display to StatusBar in src/components/StatusBar.tsx ("自動保存中...", "保存完了")
- [ ] T098 [US3] Integration test: Verify text edit → 2-second wait → auto-save execution → status update in tests/integration/auto_save.test.ts

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - 縦書き・横書き切り替え (Priority: P2)

**Goal**: ユーザーがボタン一つで縦書きと横書きを切り替えられる

**Independent Test**: ステータスバーの切り替えボタンをクリックし、テキストの表示方向が変わる

### Tests for User Story 4 (TDD必須)

- [ ] T099 [P] [US4] Frontend: Vertical writing mode state management tests in tests/unit/frontend/hooks/useEditor.test.ts
- [ ] T100 [P] [US4] Frontend: StatusBar toggle button tests in tests/component/StatusBar.test.tsx
- [ ] T101 [P] [US4] Frontend: Editor writing-mode CSS class change tests in tests/component/Editor.test.tsx

### Implementation for User Story 4

- [ ] T102 [US4] Frontend: Add vertical writing mode state management to src/App.tsx using useState
- [ ] T103 [US4] Frontend: Add vertical writing toggle button to StatusBar in src/components/StatusBar.tsx (↕/↔ icons)
- [ ] T104 [US4] Frontend: Update Editor CSS class switching in src/components/Editor.tsx (vertical/horizontal)
- [ ] T105 [US4] Frontend: Adjust vertical writing styles in src/styles/vertical_text.css (IME position, ruby display)
- [ ] T106 [US4] Integration test: Verify horizontal → vertical switch → text display direction change in tests/integration/vertical_mode.test.ts
- [ ] T107 [US4] Integration test: Verify Japanese IME input in vertical mode on Windows/macOS/Linux in tests/integration/vertical_mode.test.ts

**Checkpoint**: At this point, User Stories 1-4 should all work independently

---

## Phase 7: User Story 5 - 青空文庫形式のルビ表示 (Priority: P3)

**Goal**: ユーザーが青空文庫形式のルビ記法を入力すると、プレビューでルビが正しく表示される

**Independent Test**: `漢字《かんじ》`と入力し、プレビュー表示でルビが正しく表示される

### Tests for User Story 5 (TDD必須)

- [ ] T108 [P] [US5] Backend: ParserService.parseRuby() regex pattern tests in tests/unit/backend/services/parser_service.test.ts
- [ ] T109 [P] [US5] Backend: Document.parseContent() tests in tests/unit/backend/models/document.test.ts
- [ ] T110 [P] [US5] Frontend: parser_service.highlightRuby() tests in tests/unit/frontend/services/parser_service.test.ts

### Implementation for User Story 5

- [ ] T111 [US5] Backend: Implement ParserService.parseRuby() in electron/main/services/parser_service.ts with Aozora Bunko regex
- [ ] T112 [US5] Backend: Implement Document.parseContent() in electron/main/models/document.ts populating decorations array
- [ ] T113 [US5] Backend: Call parseContent() in DocumentService.loadDocument() in electron/main/services/document_service.ts
- [ ] T114 [US5] Frontend: Implement parser_service.highlightRuby() in src/services/parser_service.ts generating HTML <ruby> tags
- [ ] T115 [US5] Frontend: Add preview mode toggle button to Toolbar in src/components/Toolbar.tsx
- [ ] T116 [US5] Frontend: Implement PreviewPane component in src/components/PreviewPane.tsx using highlightRuby()
- [ ] T117 [US5] Frontend: Integrate editor/preview toggle in src/App.tsx
- [ ] T118 [US5] Integration test: Verify ruby notation input → preview display → ruby rendering in tests/integration/ruby_preview.test.ts
- [ ] T119 [US5] Integration test: Verify ruby display in vertical writing mode in tests/integration/ruby_preview.test.ts

**Checkpoint**: At this point, User Stories 1-5 should all work independently

---

## Phase 8: User Story 6 - メタデータ編集 (Priority: P3)

**Goal**: ユーザーがドキュメントのタイトル、著者名などのメタデータを編集できる

**Independent Test**: サイドバーのメタデータパネルでタイトルを変更し、保存後に再度開いて変更が保持されている

### Tests for User Story 6 (TDD必須)

- [ ] T120 [P] [US6] Backend: metadata:update IPC handler tests in tests/unit/backend/ipc/metadata_handlers.test.ts
- [ ] T121 [P] [US6] Backend: metadata:get IPC handler tests in tests/unit/backend/ipc/metadata_handlers.test.ts
- [ ] T122 [P] [US6] Frontend: useDocument.updateMetadata() tests in tests/unit/frontend/hooks/useDocument.test.ts
- [ ] T123 [P] [US6] Frontend: MetadataPanel component tests in tests/component/MetadataPanel.test.tsx

### Implementation for User Story 6

- [ ] T124 [US6] Backend: Implement DocumentService.updateMetadata() in electron/main/services/document_service.ts
- [ ] T125 [US6] Backend: Implement metadata:get IPC handler in electron/main/ipc/metadata_handlers.ts
- [ ] T126 [US6] Backend: Implement metadata:update IPC handler in electron/main/ipc/metadata_handlers.ts
- [ ] T127 [US6] Frontend: Implement useDocument.updateMetadata() in src/hooks/useDocument.ts
- [ ] T128 [US6] Frontend: Implement MetadataPanel component in src/components/MetadataPanel.tsx (title, author editing)
- [ ] T129 [US6] Frontend: Add character count display to StatusBar in src/components/StatusBar.tsx (excluding ruby notation)
- [ ] T130 [US6] Frontend: Integrate MetadataPanel into sidebar in src/App.tsx
- [ ] T131 [US6] Integration test: Verify metadata edit → save → reload → change persistence in tests/integration/metadata_edit.test.ts

**Checkpoint**: All user stories should now be independently functional

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T132 [P] Implement XSS sanitization with DOMPurify in src/components/PreviewPane.tsx
- [ ] T133 [P] Implement path traversal validation in electron/main/utils/path.ts and apply to all file operations
- [ ] T134 [P] Implement Japanese error message i18n dictionary with all error codes (NOT_FOUND, INVALID_FORMAT, INTEGRITY_MISMATCH, etc.) in electron/main/models/error.ts
- [ ] T135 [P] Implement keyboard shortcuts (Ctrl+S, Ctrl+O, Ctrl+N) in src/App.tsx
- [ ] T136 [P] Test Docker build and run with docker-compose.yml
- [ ] T137 [P] Update README.md with development environment setup instructions (Docker usage)
- [ ] T138 [P] Verify Japanese error messages across all components
- [ ] T139 [P] Test Windows Japanese IME (MS-IME, Google Japanese Input)
- [ ] T140 [P] Test macOS Japanese IME
- [ ] T141 [P] Test Linux Japanese IME (iBus, Fcitx)
- [ ] T142 [P] Performance benchmark: Measure 1MB file load time (target <2 seconds) in tests/benchmarks/file_io.bench.ts
- [ ] T143 [P] Performance benchmark: Measure file save time (target <1 second) in tests/benchmarks/file_io.bench.ts
- [ ] T144 [P] Performance benchmark: Measure UI response time (target <100ms) in tests/benchmarks/ui_response.bench.ts
- [ ] T145 Code cleanup and refactoring across all modules
- [ ] T146 Run quickstart.md procedures to validate setup instructions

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
- Backend services before IPC handlers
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
Task: "Backend: Metadata interface validation tests in tests/unit/backend/models/metadata.test.ts"
Task: "Backend: Document interface validation tests in tests/unit/backend/models/document.test.ts"
Task: "Frontend: EditorService.countCharacters() tests in tests/unit/frontend/services/editor_service.test.ts"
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
- **Electron IPC**: Use contextBridge + ipcMain.handle for all backend communication
- **Node.js APIs**: Use fs.promises, crypto, path modules (no Rust equivalents)

---

## Summary

**Total Tasks**: 146
**Setup**: 10 tasks (T001-T010)
**Foundational**: 33 tasks (T011-T043)
**User Story 1**: 20 tasks (T044-T063) - 7 tests + 13 implementation
**User Story 2**: 30 tasks (T064-T093) - 10 tests + 20 implementation
**User Story 3**: 5 tasks (T094-T098) - 2 tests + 3 implementation
**User Story 4**: 9 tasks (T099-T107) - 3 tests + 6 implementation
**User Story 5**: 12 tasks (T108-T119) - 3 tests + 9 implementation
**User Story 6**: 12 tasks (T120-T131) - 4 tests + 8 implementation
**Polish**: 15 tasks (T132-T146)

**Parallel Opportunities**: 78 tasks marked [P] can run in parallel
**Independent User Stories**: US1, US2, US4, US5 (4 stories can start simultaneously after Foundational)
**MVP Scope**: US1 + US2 (50 tasks total including Setup and Foundational)

**Tech Stack Alignment**:

- ✅ Electron + Node.js (Constitution v1.7.0 compliant)
- ✅ TypeScript strict mode (type safety)
- ✅ React 18 (UI framework)
- ✅ Vite (build tool)
- ✅ Vitest + Playwright + React Testing Library (testing)
- ✅ Docker single-service (containerized development)
- ✅ fs.promises + fs-extra (transactional file operations)
- ✅ Node.js crypto (SHA256 hashing)
- ✅ contextBridge + ipcMain (secure IPC)

**Next Steps**:

1. Start Phase 1 (Setup) immediately
2. Complete Phase 2 (Foundational) before any user story work
3. Begin User Story 1 and 2 in parallel (MVP)
4. Validate MVP before proceeding to P2/P3 stories
5. Run `/speckit.analyze` to verify task completeness and consistency
