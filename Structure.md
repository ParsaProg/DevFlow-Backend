📁 src/
├── 📁 config/ # DB clients, environment variables, passport/auth configs
├── 📁 middlewares/ # Global middlewares (errorHandler, rateLimiter, authGuard)
├── 📁 modules/ # Feature-driven modules (The Core)
│ ├── 📁 auth/
│ ├── 📁 projects/
│ ├── 📁 issues/
│ │ ├── issues.routes.ts # Endpoint definitions & middleware mounting
│ │ ├── issues.controller.ts # Handles HTTP request/response parsing
│ │ ├── issues.service.ts # Core business logic (Prisma queries, state checks)
│ │ └── issues.schema.ts # Input validation schemas (Zod/Valibot)
│ ├── 📁 comments/
│ ├── 📁 analytics/
│ └── 📁 activity/
├── 📁 utils/ # Shared helper functions (logger, formatters)
├── app.ts # App initialization & global middleware binding
└── server.ts # Server listener startup
