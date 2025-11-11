# ACE Service Migration: Task Breakdown & Parallelization Plan

## Summary

**Total Issues:** 46 (9 epics + 37 tasks)
**Total Estimated Time:** 7-11 days with 3-4 developers working in parallel

## Epic Overview

| Epic | Tasks | Priority | Can Start Immediately |
|------|-------|----------|----------------------|
| **Epic 1: Project Foundation** | 4 tasks | P0 | ✅ YES |
| **Epic 2: Database Layer** | 4 tasks | P0 | ✅ YES (parallel to Epic 1) |
| **Epic 3: Schema & Types** | 4 tasks | P0 | ✅ YES (parallel to Epic 1) |
| **Epic 4: DBOS Infrastructure** | 3 tasks | P0 | After Epic 1 |
| **Epic 5: Core Workflow** | 3 tasks | P1 | After Epic 2,3,4,7 |
| **Epic 6: Hono REST API** | 5 tasks | P1 | Partially parallel |
| **Epic 7: Templates & Integrations** | 4 tasks | P1 | ✅ YES (parallel to Epic 1) |
| **Epic 8: Infrastructure** | 4 tasks | P1 | After Epic 6 |
| **Epic 9: Testing & Docs** | 6 tasks | P2 | After Epic 5,6 |

## Maximum Parallelization Strategy

### **Phase 1: Foundation (Day 1-2)** - 4 developers can work in parallel

**Developer 1: Epic 1 - Project Setup**
- ✅ ACE_service-10: Initialize Node.js project
- ✅ ACE_service-11: Configure ESLint and Prettier
- ✅ ACE_service-12: Set up dev scripts and nodemon
- ✅ ACE_service-13: Create directory structure

**Developer 2: Epic 2 - Database Layer**
- ✅ ACE_service-14: Install and configure Knex
- ✅ ACE_service-15: Create database migrations
- (wait for ACE_service-10) ACE_service-16: Implement repository layer
- ACE_service-17: Add database seeding

**Developer 3: Epic 3 - Schema & Types**
- ✅ ACE_service-18: Install Zod and validation infrastructure
- ✅ ACE_service-19: Migrate core models to Zod
- ✅ ACE_service-20: Migrate LLM schemas to Zod
- ACE_service-21: Create API schemas

**Developer 4: Epic 7 - Templates & OpenAI**
- ✅ ACE_service-25: Install OpenAI SDK
- ACE_service-26: Convert reflector template
- ACE_service-27: Convert curator template
- ACE_service-28: Convert generator template

### **Phase 2: Infrastructure (Day 2-4)** - 3 developers

**Developer 1: Epic 4 - DBOS Setup**
- ACE_service-22: Install DBOS SDK (depends on ACE_service-10,14)
- ACE_service-23: Create DBOS initialization (depends on ACE_service-10,14)
- ACE_service-24: Create workflow utilities (depends on ACE_service-10,14)

**Developer 2: Epic 6 - Hono API (Part 1)**
- ACE_service-32: Install Hono (depends on ACE_service-10)
- ACE_service-33: Implement Playbooks routes (depends on ACE_service-16,21,32)
- ACE_service-35: Implement Prompt embedding (depends on ACE_service-16,21,28,32)

**Developer 3: Epic 6 - Hono API (Part 2)**
- ACE_service-34: Implement Bullets routes (depends on ACE_service-16,21,28,32)

### **Phase 3: Core Workflow (Day 4-6)** - 2-3 developers

**Developer 1: Workflow Steps**
- ACE_service-30: Implement trajectory parser (depends on ACE_service-10)
- ACE_service-29: Implement workflow steps (depends on ACE_service-16,20,25,26,27)

**Developer 2: Main Workflow**
- ACE_service-31: Implement LearnWorkflow (depends on ACE_service-24,29,30)

**Developer 3: Learning API**
- ACE_service-36: Implement Learning routes (depends on ACE_service-16,21,31,32)

### **Phase 4: Infrastructure & Testing (Day 6-9)** - 3 developers

**Developer 1: Docker & Deployment**
- ACE_service-37: Create Docker configuration (depends on ACE_service-36)
- ACE_service-38: Create dev Docker Compose (depends on ACE_service-37)
- ACE_service-39: Create migration scripts (depends on ACE_service-15,17)
- ACE_service-40: Document environment variables (depends on ACE_service-10)

**Developer 2: Testing Infrastructure**
- ACE_service-41: Set up Jest (depends on ACE_service-10)
- ACE_service-42: Write step function tests (depends on ACE_service-29,41)
- ACE_service-43: Write workflow integration tests (depends on ACE_service-31,41)
- ACE_service-44: Write API integration tests (depends on ACE_service-33-36,41)

**Developer 3: Documentation**
- ACE_service-45: Create migration guide (depends on ACE_service-40)
- ACE_service-46: Create README (depends on ACE_service-40,45)

## Dependency Graph (Critical Path)

```
ACE_service-10 (Init TypeScript)
    ├─→ ACE_service-14 (Knex)
    │       ├─→ ACE_service-15 (Migrations)
    │       │       ├─→ ACE_service-16 (Repositories)
    │       │       │       ├─→ ACE_service-29 (Steps)
    │       │       │       │       └─→ ACE_service-31 (Workflow)
    │       │       │       │               └─→ ACE_service-36 (Learning API)
    │       │       │       │                       └─→ ACE_service-37 (Docker)
    │       │       │       └─→ ACE_service-33-35 (API Routes)
    │       │       └─→ ACE_service-39 (Migration scripts)
    │       └─→ ACE_service-22 (DBOS SDK)
    │               └─→ ACE_service-23-24 (DBOS Init)
    ├─→ ACE_service-18 (Zod)
    │       ├─→ ACE_service-19-20 (Schemas)
    │       │       └─→ ACE_service-21 (API Schemas)
    │       └─→ ACE_service-25 (OpenAI)
    │               └─→ ACE_service-26-28 (Templates)
    └─→ ACE_service-32 (Hono)
            └─→ API Routes (33-36)
```

## Tasks Ready to Start NOW (No Blockers)

These 9 tasks can all start immediately in parallel:

1. ✅ **ACE_service-10**: Initialize Node.js with TypeScript (P0)
2. ✅ **ACE_service-11**: Configure ESLint and Prettier (P0)
3. ✅ **ACE_service-12**: Set up dev scripts (P0)
4. ✅ **ACE_service-13**: Create directory structure (P0)
5. ✅ **ACE_service-14**: Install Knex (P0)
6. ✅ **ACE_service-15**: Create migrations (P0)
7. ✅ **ACE_service-18**: Install Zod (P0)
8. ✅ **ACE_service-19**: Core model schemas (P0)
9. ✅ **ACE_service-25**: Install OpenAI SDK (P0)

## Key Benefits of This Migration

1. **Simpler Architecture**: 2 services instead of 5 (60% reduction)
2. **Lower Resource Usage**: No separate Temporal server
3. **Faster Development**: Full TypeScript with hot reload
4. **Better Type Safety**: Zod + TypeScript end-to-end
5. **Easier Debugging**: DBOS CLI tools + PostgreSQL queries

## Commands to Get Started

```bash
# View all issues
bd list

# View tasks ready to work on
bd ready

# View specific issue
bd get ACE_service-10

# Update issue status
bd update ACE_service-10 --status in-progress

# Close completed issue
bd close ACE_service-10 --reason "Completed Node.js initialization"

# View dependency tree
bd dep tree

# View dependencies for specific issue
bd dep tree ACE_service-31
```

## Latest Dependency Versions (as of 2025-11-10)

- **typescript**: ^5.7.2
- **@types/node**: ^22.10.0
- **@dbos-inc/dbos-sdk**: ^2.8.1
- **hono**: ^4.6.14
- **knex**: ^3.1.0
- **zod**: ^3.24.1
- **openai**: ^4.77.3
- **jest**: ^29.7.0
- **eslint**: ^9.16.0
- **prettier**: ^3.4.2

## Success Metrics

- [ ] All 46 issues closed
- [ ] All tests passing
- [ ] API backward compatible with Python version
- [ ] Docker Compose starts successfully
- [ ] Migration guide reviewed
- [ ] Team trained on DBOS workflows
- [ ] Production deployment successful

---

**Created:** 2025-11-10
**Total Tasks:** 46
**Estimated Completion:** 7-11 days with 3-4 developers
