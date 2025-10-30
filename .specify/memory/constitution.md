<!--
Sync Impact Report:
- Version change: 1.3.0 → 1.4.0
- Added principles: XV. Containerized Development
- Modified sections: Technical Standards (added Docker requirements), Development Workflow (added container setup requirements)
- Templates requiring updates: ⚠ pending (plan-template.md may need Docker context fields)
- Follow-up TODOs: None - Docker policies integrated
-->

# Meddle Constitution

## Core Principles

### I. Data Integrity First

File integrity MUST be guaranteed at all times through content hashing and transactional saves. All document operations MUST verify checksums before and after modifications. Atomic operations MUST prevent partial write states that could corrupt user data.

**Rationale**: User creative work is irreplaceable; integrity failures destroy trust and productivity.

### II. Japanese Language Optimization

User interface MUST prioritize Japanese text processing including vertical writing mode, ruby notation support, and IME compatibility. All text handling MUST correctly process Aozora Bunko format and preserve Japanese typographical conventions.

**Rationale**: Japanese creative writing has unique requirements that general-purpose editors fail to address adequately.

### III. Clean Architecture Boundaries

Frontend (React/TypeScript) and backend (Rust/Tauri) MUST communicate exclusively through well-defined IPC commands. Each layer MUST maintain single responsibility and avoid cross-layer leakage of implementation details.

**Rationale**: Clear separation enables independent development, testing, and maintenance of each layer.

### IV. Type Safety Throughout

All data structures MUST be statically typed with compile-time validation. Frontend TypeScript interfaces MUST match backend Rust structures exactly. Runtime type checking MUST handle IPC boundary validation.

**Rationale**: Type safety prevents runtime errors and enables confident refactoring as the application evolves.

### V. User Data Sovereignty

User documents MUST be stored in human-readable formats on the local filesystem. File formats MUST remain accessible without the application. No vendor lock-in MUST exist for user creative content.

**Rationale**: Creative work outlives software; users must retain full control and access to their content.

### VI. Japanese Development Communication

All development discussions, documentation, and technical communication MUST be conducted in Japanese. Code comments, commit messages, and development notes MUST be written in Japanese to ensure accessibility for Japanese developers.

**Rationale**: Development efficiency increases when team members can communicate in their native language; reduces translation overhead and miscommunication.

### VII. Japanese Developer Experience

All developer-facing messages including error messages, debug output, and development tools MUST provide Japanese text. Build errors, test failures, and debugging information MUST be presented in Japanese to reduce cognitive load during development.

**Rationale**: Developer productivity improves when technical feedback is provided in familiar language; reduces context switching between languages during problem-solving.

### VIII. Test-Driven Development

All new functionality MUST be implemented using test-driven development methodology. Tests MUST be written before implementation, verified to fail, then implementation MUST make tests pass. No code MUST be committed without corresponding tests.

**Rationale**: TDD ensures code quality, prevents regressions, and serves as living documentation; critical for maintaining reliability in creative writing software.

### IX. Component Architecture

Frontend components MUST follow single responsibility principle with clear separation between UI and business logic. Hooks MUST handle state management, services MUST handle business logic, and components MUST focus solely on rendering. Component composition MUST prefer explicit prop passing over implicit context dependencies.

**Rationale**: Clear component boundaries enable independent testing, reusability, and maintainable code; prevents logic leakage between presentation and business layers.

### X. State Management Optimization

Context API MUST be limited to low-frequency global state (dialogs, settings, themes). High-frequency state like document content MUST use specialized hooks to prevent unnecessary re-renders. State updates MUST be optimized through proper memoization and callback patterns.

**Rationale**: Performance degradation from excessive re-renders destroys user experience in text editing applications; proper state management ensures responsive UI.

### XI. Performance-First UI

UI responsiveness MUST be maintained through debounced operations, proper async handling, and performance monitoring. Auto-save MUST use 2-second debounce, large documents MUST implement virtual scrolling, and memory usage MUST remain bounded. IME input handling MUST be optimized for Japanese text entry.

**Rationale**: Text editors require instant feedback; performance issues break writing flow and reduce productivity for creative work.

### XII. Rust Safety & Performance

Backend code MUST leverage Rust's ownership system for memory safety without garbage collection overhead. Error handling MUST use typed Result types with structured error codes. All Tauri commands MUST return ApiError for consistent frontend error handling. Performance-critical operations MUST avoid unnecessary allocations and copying.

**Rationale**: Rust's zero-cost abstractions and memory safety enable reliable high-performance backend operations essential for real-time document editing without compromising safety.

### XIII. Service Layer Architecture

Backend MUST be organized into clear service layers: DocumentService for business logic, FileService for I/O operations, IntegrityService for data validation, and MetadataService for document metadata. Each service MUST have single responsibility with explicit dependency injection. Service methods MUST be stateless and independently testable.

**Rationale**: Clear service separation enables modular development, comprehensive testing, and maintainable code; prevents business logic from spreading across multiple concerns.

### XIV. Transactional File Operations

All file operations MUST be atomic using temporary directories and atomic swaps. Write operations MUST create backups before modification with automatic rollback on failure. File permissions MUST be verified before operations. Directory operations MUST handle concurrent access safely.

**Rationale**: File corruption destroys user creative work; transactional operations with rollback capabilities ensure data integrity even during system failures or interruptions.

### XV. Containerized Development

Development and deployment environments MUST be containerized using Docker. Container configuration MUST be defined in docker-compose.yml for consistent environment setup. Services MUST be orchestrated using `docker compose` command. Container images MUST use multi-stage builds to minimize size. Development containers MUST mount source code as volumes for hot-reload capability.

**Rationale**: Containerization ensures consistent development environments across team members and platforms; eliminates "works on my machine" issues and simplifies onboarding for new developers.

## Technical Standards

### File Format Requirements

- Documents MUST use folder-based storage (.meddle directories)
- Content MUST be stored in plain text using Aozora Bunko format
- Metadata MUST be stored in JSON format with ISO8601 timestamps
- File integrity MUST be maintained through SHA256 content hashing

### Error Handling Standards

- All Rust errors MUST be typed and map to structured frontend error codes
- User-facing error messages MUST be localized in Japanese
- Developer-facing error messages MUST be provided in Japanese
- Critical errors MUST preserve user work through auto-save mechanisms
- Network-independent operation MUST be guaranteed

### Performance Requirements

- Document loading MUST complete within 2 seconds for files up to 1MB
- Auto-save MUST use 2-second debounce to prevent excessive I/O
- UI responsiveness MUST be maintained through proper async handling
- Memory usage MUST remain bounded for large documents

### Testing Standards

- All code MUST have corresponding unit tests written in TDD style
- Test names and assertions MUST be written in Japanese
- Test coverage MUST maintain minimum 90% for core functionality
- Integration tests MUST verify end-to-end user workflows

### Frontend Standards

- Components MUST be organized by feature with clear separation (components/, hooks/, services/, types/)
- TypeScript MUST be used with strict mode enabled for all frontend code
- State management MUST follow Context API limitations (low-frequency only)
- UI components MUST support both horizontal and vertical writing modes
- XSS protection MUST be implemented through DOMPurify sanitization
- Japanese text input MUST be tested on Windows, macOS, and Linux platforms

### Backend Standards

- Rust code MUST use strict compiler settings with deny(unsafe_code) for core modules
- All Tauri commands MUST return Result<T, ApiError> for consistent error handling
- Service layer organization MUST follow dependency injection patterns
- File operations MUST use transactional patterns with backup/rollback capabilities
- Path validation MUST prevent directory traversal attacks
- Async operations MUST use tokio::task::spawn_blocking for I/O bound work
- Dependencies MUST be managed through Cargo.toml with explicit version constraints
- Security-sensitive operations MUST undergo additional review and testing

### Docker Standards

- All services MUST be defined in docker-compose.yml with explicit version tags
- Container images MUST use official base images from trusted registries
- Multi-stage builds MUST separate build and runtime dependencies
- Development containers MUST use volume mounts for source code hot-reload
- Environment variables MUST be used for configuration (no hardcoded values)
- Container health checks MUST be defined for all services
- Container resource limits (CPU, memory) MUST be specified for production
- Docker networking MUST use bridge or custom networks (no host mode in production)

## Development Workflow

### Implementation Requirements

- All features MUST implement both frontend and backend components
- TypeScript interfaces MUST be validated against Rust structures
- Integration tests MUST verify IPC command correctness
- Japanese text handling MUST be tested on all target platforms
- Tests MUST be written before implementation (TDD mandatory)
- Frontend components MUST be developed with Japanese UI considerations
- Backend services MUST be designed with clear separation of concerns
- Development environment MUST be set up using `docker compose up`

### Environment Setup

- New developers MUST be able to start development using only `docker compose up`
- All dependencies MUST be installed within containers (no host installation required except Docker)
- Database migrations and seed data MUST run automatically on container startup
- Container logs MUST be accessible via `docker compose logs`
- Hot-reload MUST work for both frontend and backend code changes

### Code Review Standards

- Constitution compliance MUST be verified in all pull requests
- Type safety MUST be demonstrated through compile-time validation
- Error handling paths MUST include user experience considerations
- Performance impact MUST be measured for document operations
- Test coverage and TDD compliance MUST be verified
- All code review discussions MUST be conducted in Japanese
- Component architecture and state management patterns MUST be validated
- Service layer architecture and dependency patterns MUST be reviewed
- File operation safety and transactional integrity MUST be verified
- Docker configuration changes MUST be tested in clean container environment

### Quality Gates

- Unit tests MUST cover all service layer functionality
- Integration tests MUST verify document save/load cycles
- UI tests MUST validate Japanese text input and display
- Security tests MUST verify file path validation and permissions
- All tests MUST pass before merging
- Code MUST not be committed without tests (TDD enforcement)
- Frontend performance benchmarks MUST be maintained
- Japanese IME compatibility MUST be verified before release
- Backend security checks MUST verify path traversal protection
- File operation integrity MUST be validated through corruption testing
- Docker builds MUST succeed without errors or warnings
- Container health checks MUST pass before deployment

## Governance

This constitution defines the non-negotiable architectural principles for Meddle development. All design decisions MUST align with these principles. Proposed changes MUST demonstrate benefit to Japanese creative writing workflows.

Code reviews MUST verify constitution compliance. Complexity that conflicts with these principles MUST be rejected or refactored. Performance optimizations MUST not compromise data integrity or user sovereignty.

Development teams MUST conduct all technical discussions in Japanese. Development tools and processes MUST support Japanese language requirements for optimal developer experience.

Frontend development MUST prioritize user experience for Japanese creative writing through optimized component architecture, performance-conscious state management, and responsive UI patterns.

Backend development MUST ensure data safety and performance through Rust's safety guarantees, clear service architecture, and transactional file operations with integrity protection.

Containerized environments MUST be maintained and updated regularly. Docker configurations MUST be tested in isolation to prevent environment-specific issues.

**Version**: 1.4.0 | **Ratified**: 2025-10-28 | **Last Amended**: 2025-10-30
