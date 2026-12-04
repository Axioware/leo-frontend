# Atlas CRM (frontend demo)

React + TypeScript + Vite. No backend: all data is fake, actions are simulated, and changes are stored only in the visitor's browser.

```bash
npm ci
npm run dev          # local development
npm run build        # type-check and build to dist/
npm run test:routes  # route tests (needs Google Chrome)
```

## Deploy to Vercel

`vercel.json` already holds the build settings, the single-page-app rewrite and a `noindex` header. No environment variables are needed.

```bash
npx vercel login
npx vercel           # preview; choose the project name when asked
npx vercel --prod    # live URL
```

The Vercel Hobby plan is for non-commercial use only. The site has no login, so anyone with the URL can open it.
