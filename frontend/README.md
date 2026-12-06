# SkillSync frontend

React 19, TypeScript, Vite and Tailwind CSS v4, with a shadcn-compatible component layer
(`src/components/ui`, `@/lib/utils`, `components.json`).

## Scripts

```bash
npm run dev      # Vite dev server on http://127.0.0.1:5173
npm run build    # typecheck + production build
npm run lint     # eslint
npm run preview  # preview the build
```

## Design foundation

- Tokens live in `src/index.css` under `@theme` (near-black surface, navy depth, one amber accent).
- Animation respects `prefers-reduced-motion` and the in-page "Reduce motion" switch.
- Brand assets in `public/` are derived from `logo.png` (`logo-transparent.png`, app icons,
  `og-image.png`).

## Environment

See `.env.example`: API origin, canonical site URL and optional GA4 measurement id.
