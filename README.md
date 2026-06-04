# Haadi Shipping

Shipping vehicles and goods from the U.S. to Africa. Reliable ocean container logistics platform.

Two apps in one codebase:
- Customer portal (authenticated)
- Staff / Admin operations dashboard (authenticated, role-based)

See detailed product spec: `docs/PRODUCT_SPEC.md`
Full technical + product continuation analysis + next-10 tasks: `docs/PROJECT_ANALYSIS_AND_ROADMAP.md`

## Tech

- Next.js (App Router) 16 + TypeScript
- Tailwind CSS
- Supabase (Postgres + Auth + Storage)
- Deploy: Vercel

## Getting Started

```bash
npm install
npm run dev
```

Visit http://localhost:3000 (marketing shell is live; full customer & staff apps are being built per the roadmap).

### Environment

Copy `.env.local.example` → `.env.local` and fill in your Supabase project keys (provisioned).

## Current Status

This is a **greenfield** implementation. We've completed:
- Project scaffolding + Supabase client setup for App Router
- Initial marketing homepage matching the product tone
- Comprehensive analysis + 11-section roadmap (see docs/)
- The next steps are defined and prioritized in PROJECT_ANALYSIS_AND_ROADMAP.md

## Next (per roadmap)

Follow the exact "Immediate Next 10 Tasks" list in the analysis doc. First task in progress: package naming, clean CSS, foundation commits.

## Foundation documents (committed)

- PRODUCT_SPEC.md — authoritative feature + data requirements
- PROJECT_ANALYSIS_AND_ROADMAP.md — 11-section diagnosis, vision, architecture, prioritized tasks, build plan

## License

Private — internal use.
