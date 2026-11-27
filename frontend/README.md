# Dev Hub Frontend

Production React + TypeScript frontend for **Dev Hub**, integrated directly with the Express + Prisma backend.

## Tech Stack

- **Core**: React 19, TypeScript, Vite
- **Styling & UI**: Tailwind CSS v4, CSS variables (Light / Dark / System theme), Radix UI primitives, Lucide React, Sonner, Recharts
- **State & Data**: Redux Toolkit, React Redux, RTK Query + Axios (with credentialed HTTP-only refresh cookie interception and normalized error handling)
- **Routing & Forms**: React Router DOM v7, React Hook Form, Zod
- **Testing & Quality**: Vitest, React Testing Library, ESLint, TypeScript

## Environment Setup

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Required environment variable:

- `VITE_API_URL` — Backend origin URL (default `http://localhost:3000`). Backend endpoints mount directly at `/auth/api/v1`, `/organization/api/v1`, `/team/api/v1`, `/task/api/v1`, and `/invitation/api/v1`.

## Scripts

```bash
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
npm run typecheck  # TypeScript check
npm run lint       # ESLint check
npm run test       # Vitest + React Testing Library suite
npm run build      # Production build (tsc -b && vite build)
```

## Documentation

See [`docs/BACKEND_INTEGRATION.md`](./docs/BACKEND_INTEGRATION.md) for the complete verified backend API contract, enums, authorization rules, and unsupported feature fallbacks.
