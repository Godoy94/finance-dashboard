# Aurum — Vue

Versão em Vue 3, Vite, TypeScript e Pinia do painel de finanças. O contexto do projeto, as capturas e a comparação com Angular e React estão no [README da raiz](../README.md).

Requer Node.js 22.

```bash
npm install
npm run dev
npm test
npm run build
```

O `npm test` roda a regra de negócio e os fluxos da tela com Vitest e Testing Library. O passo a passo está no [README da raiz](../README.md).

Na Vercel, use esta pasta como Root Directory. O `vercel.json` publica o `dist` como SPA.
