# Aurum — React

Versão em React, Vite e TypeScript do painel de finanças. O contexto do projeto, as capturas e a comparação com Angular e Vue estão no [README da raiz](../README.md).

Requer Node.js 22.

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

O `npm test` roda a regra de negócio e os fluxos da tela com Vitest e Testing Library. O `npm run lint` usa o oxlint. O passo a passo está no [README da raiz](../README.md).

Na Vercel, use esta pasta como Root Directory. O `vercel.json` publica o `dist` como SPA.
