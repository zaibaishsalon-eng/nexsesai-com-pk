# Architecture Rules

- Keep primary public destinations in `MainNavigation` so landing and workspace navigation remain consistent.
- Manage appearance through the global ThemeProvider and theme registry, with local selection taking precedence over profile defaults, so themes persist and apply consistently across pages.
- Render live theme effects in one noninteractive canvas beneath the application, capped at 24 FPS and 1.5 device pixel ratio, pausing when hidden or reduced motion is requested, to protect readability and performance.
- Enforce all usage quotas, model locks and admin/BYOK bypasses server-side in `supabase/functions/_shared/usage.ts`; client-side checks are only for the UI and can never be the enforcement point.
- Bypass order in `_shared/usage.ts`: admin key → `user_roles` admin (via `has_role`) → stored BYOK key (`user_secrets.byok_api_key`) → plan-based daily (free: 50 chat / 10 images) or monthly (Pro: 500 images) limits.
- Keep user-supplied AI provider keys in page memory only; direct browser calls avoid workspace AI usage, while existing authenticated chat history remains persisted through the app.
- Run browser photo enhancement and compression locally with bounded Canvas dimensions; move heavy enhancement pixel loops to a Web Worker so the UI stays responsive.
