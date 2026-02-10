# Skills & Commands Catalog

**175 skills + 42 commands** included from open-source repositories. Ready to install.

## Quick Install

```bash
# Install ALL skills + commands
bash install-skills.sh

# Or selectively:
cp skills/toolkit/*.md ~/.claude/skills/        # 35 toolkit skills
cp skills/agile/*.md ~/.claude/skills/          # 98 agile workflow skills
cp commands/toolkit/*.md ~/.claude/commands/     # 42 toolkit commands
```

---

## Toolkit Skills (35) — `tk-*`

Expert knowledge bases for specific technologies. From [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit).

| Skill | Category | Description |
|-------|----------|-------------|
| `tk-accessibility-wcag` | Frontend | WCAG compliance, aria attributes, screen reader testing |
| `tk-api-design-patterns` | Backend | REST/GraphQL API design, versioning, pagination, HATEOAS |
| `tk-authentication-patterns` | Security | OAuth2, JWT, session management, MFA, RBAC |
| `tk-aws-cloud-patterns` | Cloud | AWS services, Lambda, S3, DynamoDB, CloudFormation, CDK |
| `tk-ci-cd-pipelines` | DevOps | GitHub Actions, GitLab CI, Jenkins, pipeline optimization |
| `tk-continuous-learning` | Meta | Learning patterns, knowledge management, skill development |
| `tk-data-engineering` | Data | ETL pipelines, data lakes, streaming, Apache Spark/Kafka |
| `tk-database-optimization` | Database | Query optimization, indexing, sharding, replication |
| `tk-devops-automation` | DevOps | Infrastructure as code, automation scripts, deployment |
| `tk-django-patterns` | Python | Django ORM, views, middleware, admin customization |
| `tk-docker-best-practices` | DevOps | Multi-stage builds, layer optimization, security scanning |
| `tk-frontend-excellence` | Frontend | CSS architecture, performance, accessibility, animations |
| `tk-git-advanced` | Git | Rebasing, bisect, worktrees, hooks, advanced workflows |
| `tk-golang-idioms` | Go | Goroutines, channels, interfaces, error handling, testing |
| `tk-graphql-design` | API | Schema design, resolvers, subscriptions, federation |
| `tk-kubernetes-operations` | DevOps | Deployments, services, ingress, helm, operators, CRDs |
| `tk-llm-integration` | AI | LLM APIs, prompt engineering, RAG, embeddings, fine-tuning |
| `tk-mcp-development` | MCP | MCP server development, tools, resources, transports |
| `tk-microservices-design` | Architecture | Service decomposition, API gateways, saga patterns |
| `tk-mobile-development` | Mobile | React Native, Flutter, mobile-specific patterns |
| `tk-monitoring-observability` | DevOps | Prometheus, Grafana, OpenTelemetry, distributed tracing |
| `tk-nextjs-mastery` | Frontend | App Router, SSR/SSG, middleware, API routes, caching |
| `tk-performance-optimization` | Performance | Profiling, caching, lazy loading, bundle optimization |
| `tk-postgres-optimization` | Database | PostgreSQL indexes, EXPLAIN, partitioning, pg_stat |
| `tk-prompt-engineering` | AI | Prompt design, chain-of-thought, few-shot, system prompts |
| `tk-python-best-practices` | Python | Type hints, async/await, dataclasses, testing, packaging |
| `tk-react-patterns` | Frontend | Hooks, context, suspense, server components, state mgmt |
| `tk-redis-patterns` | Database | Caching strategies, pub/sub, streams, data structures |
| `tk-rust-systems` | Systems | Ownership, lifetimes, async Rust, FFI, unsafe |
| `tk-security-hardening` | Security | OWASP, CSP, CORS, rate limiting, input validation |
| `tk-springboot-patterns` | Java | Spring Boot, dependency injection, JPA, security |
| `tk-tdd-mastery` | Testing | Red-green-refactor, mocking, test doubles, BDD |
| `tk-testing-strategies` | Testing | Unit/integration/E2E testing, coverage, test architecture |
| `tk-typescript-advanced` | TypeScript | Generics, utility types, decorators, module augmentation |
| `tk-websocket-realtime` | Backend | WebSocket, SSE, Socket.io, real-time architecture |

---

## Toolkit Commands (42) — `tk-*`

Actionable commands that execute workflows. From [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit).

### Architecture (6)
| Command | Description |
|---------|-------------|
| `tk-architecture-adr` | Write an Architecture Decision Record |
| `tk-architecture-design-review` | Conduct a structured design review |
| `tk-architecture-diagram` | Generate Mermaid diagrams from codebase |
| `tk-architecture-migrate` | Plan and execute framework/library migration |
| `tk-architecture-plan` | Create structured implementation plan |
| `tk-architecture-refactor` | Systematic refactoring of a code area |

### DevOps (5)
| Command | Description |
|---------|-------------|
| `tk-devops-ci-pipeline` | Generate CI pipeline (GitHub Actions) |
| `tk-devops-deploy` | Deploy with pre/post checks |
| `tk-devops-dockerfile` | Generate optimized Dockerfile |
| `tk-devops-k8s-manifest` | Generate Kubernetes manifests |
| `tk-devops-monitor` | Set up monitoring and alerting |

### Documentation (5)
| Command | Description |
|---------|-------------|
| `tk-documentation-api-docs` | Generate API docs from route definitions |
| `tk-documentation-doc-gen` | Generate documentation from codebase |
| `tk-documentation-memory-bank` | Update project CLAUDE.md memory bank |
| `tk-documentation-onboard` | Generate onboarding guide for new devs |
| `tk-documentation-update-codemap` | Update project codemap |

### Git (7)
| Command | Description |
|---------|-------------|
| `tk-git-changelog` | Generate changelog from git history |
| `tk-git-commit` | Analyze staged changes, generate commit message |
| `tk-git-fix-issue` | Fix a GitHub issue by number (branch + PR) |
| `tk-git-pr-create` | Create PR with structured description |
| `tk-git-pr-review` | Review a PR by number |
| `tk-git-release` | Create tagged release with auto notes |
| `tk-git-worktree` | Set up git worktrees for parallel dev |

### Refactoring (5)
| Command | Description |
|---------|-------------|
| `tk-refactoring-cleanup` | Remove dead code, unused imports |
| `tk-refactoring-dead-code` | Find and remove dead code |
| `tk-refactoring-extract` | Extract function/component/module |
| `tk-refactoring-rename` | Rename symbol across entire codebase |
| `tk-refactoring-simplify` | Simplify code for readability |

### Security (5)
| Command | Description |
|---------|-------------|
| `tk-security-audit` | Full security audit (OWASP categories) |
| `tk-security-csp` | Generate Content Security Policy headers |
| `tk-security-dependency-audit` | Audit dependencies for vulnerabilities |
| `tk-security-hardening` | Apply security hardening measures |
| `tk-security-secrets-scan` | Scan for leaked secrets, API keys, tokens |

### Testing (6)
| Command | Description |
|---------|-------------|
| `tk-testing-e2e` | Generate E2E tests with Playwright |
| `tk-testing-integration-test` | Generate integration tests |
| `tk-testing-snapshot-test` | Generate snapshot tests |
| `tk-testing-tdd` | Start a TDD cycle for a feature |
| `tk-testing-test-coverage` | Analyze test coverage gaps |
| `tk-testing-test-fix` | Diagnose and fix failing tests |

### Workflow (3)
| Command | Description |
|---------|-------------|
| `tk-workflow-checkpoint` | Save session checkpoint |
| `tk-workflow-orchestrate` | Run multi-step coordinated workflow |
| `tk-workflow-wrap-up` | End session with summary and memory update |

---

## Agile Workflow Skills (98) — `ln-*`

Complete Agile SDLC automation. From [claude-code-skills](https://github.com/levnikolaevich/claude-code-skills).

### Research (2)
| Skill | Description |
|-------|-------------|
| `ln-001-standards-researcher` | Research industry standards and best practices |
| `ln-002-best-practices-researcher` | Research coding and architecture best practices |

### Documentation Pipeline (100-150)
| Skill | Description |
|-------|-------------|
| `ln-100-documents-pipeline` | Full documentation pipeline orchestrator |
| `ln-110-project-docs-coordinator` | Coordinate project documentation creation |
| `ln-111-root-docs-creator` | Create root-level project docs (README, etc.) |
| `ln-112-project-core-creator` | Create core project documentation |
| `ln-113-backend-docs-creator` | Create backend API and service docs |
| `ln-114-frontend-docs-creator` | Create frontend component and UI docs |
| `ln-115-devops-docs-creator` | Create DevOps and infrastructure docs |
| `ln-120-reference-docs-creator` | Create reference documentation |
| `ln-130-tasks-docs-creator` | Create task and workflow documentation |
| `ln-140-test-docs-creator` | Create test strategy and plan docs |
| `ln-150-presentation-creator` | Create project presentations |

### Scope & Planning (200-230)
| Skill | Description |
|-------|-------------|
| `ln-200-scope-decomposer` | Decompose project scope into epics and stories |
| `ln-201-opportunity-discoverer` | Discover improvement opportunities |
| `ln-210-epic-coordinator` | Coordinate epic-level planning |
| `ln-220-story-coordinator` | Coordinate user story creation |
| `ln-221-story-creator` | Create detailed user stories |
| `ln-222-story-replanner` | Replan stories based on feedback |
| `ln-230-story-prioritizer` | Prioritize stories by business value |

### Task Execution (300-404)
| Skill | Description |
|-------|-------------|
| `ln-300-task-coordinator` | Coordinate task execution |
| `ln-301-task-creator` | Create granular development tasks |
| `ln-302-task-replanner` | Replan tasks when blocked |
| `ln-310-story-validator` | Validate story completeness |
| `ln-311-agent-reviewer` | Review agent work output |
| `ln-400-story-executor` | Execute user stories end-to-end |
| `ln-401-task-executor` | Execute individual development tasks |
| `ln-402-task-reviewer` | Review completed tasks |
| `ln-403-task-rework` | Rework tasks that failed review |
| `ln-404-test-executor` | Execute test plans |

### Quality Gates (500-523)
| Skill | Description |
|-------|-------------|
| `ln-500-story-quality-gate` | Quality gate for story completion |
| `ln-510-quality-coordinator` | Coordinate quality assurance |
| `ln-511-code-quality-checker` | Check code quality metrics |
| `ln-512-agent-reviewer` | Agent-based code review |
| `ln-513-regression-checker` | Check for regressions |
| `ln-520-test-planner` | Plan test strategy |
| `ln-521-test-researcher` | Research testing approaches |
| `ln-522-manual-tester` | Manual testing procedures |
| `ln-523-auto-test-planner` | Plan automated test suites |

### Auditing (600-653)
| Skill | Description |
|-------|-------------|
| `ln-600-docs-auditor` | Audit documentation completeness |
| `ln-601-semantic-content-auditor` | Audit semantic content quality |
| `ln-610-code-comments-auditor` | Audit code comments quality |
| `ln-620-codebase-auditor` | Full codebase audit |
| `ln-621-security-auditor` | Security vulnerability audit |
| `ln-622-build-auditor` | Build configuration audit |
| `ln-623-code-principles-auditor` | SOLID/DRY/KISS principles audit |
| `ln-624-code-quality-auditor` | Code quality metrics audit |
| `ln-625-dependencies-auditor` | Dependency health audit |
| `ln-626-dead-code-auditor` | Dead code detection audit |
| `ln-627-observability-auditor` | Logging and monitoring audit |
| `ln-628-concurrency-auditor` | Concurrency and threading audit |
| `ln-629-lifecycle-auditor` | Application lifecycle audit |
| `ln-630-test-auditor` | Test suite quality audit |
| `ln-631-test-business-logic-auditor` | Business logic test coverage audit |
| `ln-632-test-e2e-priority-auditor` | E2E test priority audit |
| `ln-633-test-value-auditor` | Test value and ROI audit |
| `ln-634-test-coverage-auditor` | Test coverage analysis audit |
| `ln-635-test-isolation-auditor` | Test isolation and independence audit |
| `ln-640-pattern-evolution-auditor` | Design pattern evolution audit |
| `ln-641-pattern-analyzer` | Pattern recognition and analysis |
| `ln-642-layer-boundary-auditor` | Architecture layer boundary audit |
| `ln-643-api-contract-auditor` | API contract compliance audit |
| `ln-650-persistence-performance-auditor` | Database performance audit |
| `ln-651-query-efficiency-auditor` | Query efficiency analysis |
| `ln-652-transaction-correctness-auditor` | Transaction correctness audit |
| `ln-653-runtime-performance-auditor` | Runtime performance profiling audit |

### Project Bootstrap (700-783)
| Skill | Description |
|-------|-------------|
| `ln-700-project-bootstrap` | Full project bootstrap orchestrator |
| `ln-710-dependency-upgrader` | Upgrade project dependencies |
| `ln-711-npm-upgrader` | Upgrade npm packages |
| `ln-712-nuget-upgrader` | Upgrade NuGet packages |
| `ln-713-pip-upgrader` | Upgrade pip packages |
| `ln-720-structure-migrator` | Migrate project structure |
| `ln-721-frontend-restructure` | Restructure frontend codebase |
| `ln-722-backend-generator` | Generate backend boilerplate |
| `ln-723-seed-data-generator` | Generate seed/dummy data |
| `ln-724-artifact-cleaner` | Clean build artifacts |
| `ln-730-devops-setup` | Set up DevOps infrastructure |
| `ln-731-docker-generator` | Generate Docker configuration |
| `ln-732-cicd-generator` | Generate CI/CD pipeline |
| `ln-733-env-configurator` | Configure environments |
| `ln-740-quality-setup` | Set up quality tools |
| `ln-741-linter-configurator` | Configure linters (ESLint, etc.) |
| `ln-742-precommit-setup` | Set up pre-commit hooks |
| `ln-743-test-infrastructure` | Set up test infrastructure |
| `ln-750-commands-generator` | Generate project commands |
| `ln-751-command-templates` | Command template library |
| `ln-760-security-setup` | Set up security infrastructure |
| `ln-761-secret-scanner` | Configure secret scanning |
| `ln-770-crosscutting-setup` | Set up cross-cutting concerns |
| `ln-771-logging-configurator` | Configure logging framework |
| `ln-772-error-handler-setup` | Set up error handling |
| `ln-773-cors-configurator` | Configure CORS policies |
| `ln-774-healthcheck-setup` | Set up health check endpoints |
| `ln-775-api-docs-generator` | Generate OpenAPI/Swagger docs |
| `ln-780-bootstrap-verifier` | Verify project bootstrap |
| `ln-781-build-verifier` | Verify build configuration |
| `ln-782-test-runner` | Execute test suites |
| `ln-783-container-launcher` | Launch containerized services |

---

## Sources & Credits

| Collection | Author | Repo | License |
|------------|--------|------|---------|
| Toolkit Skills + Commands | [@rohitg00](https://github.com/rohitg00) | [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit) | MIT |
| Agile Workflow Skills | [@levnikolaevich](https://github.com/levnikolaevich) | [claude-code-skills](https://github.com/levnikolaevich/claude-code-skills) | MIT |
