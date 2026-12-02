# Aurum — Angular

Versão em Angular (componentes standalone e Signals) do painel de finanças. O contexto do projeto, as capturas e a comparação com React e Vue estão no [README da raiz](../README.md).

Requer Node.js 22.

```bash
npm install
npm start
npm test
npm run build
```

O `npm test` roda a regra de negócio e os fluxos da tela: lançar, buscar, trocar de mês, tema, metas e os estados vazios. O passo a passo está no [README da raiz](../README.md).

Na Vercel, use esta pasta como Root Directory. O `vercel.json` publica o `dist` como SPA.
