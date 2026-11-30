# Aurum

Painel de finanças pessoais, escrito três vezes no mesmo monorepo: [Angular](angular/), [React](react/) e [Vue](vue/). As três versões têm as mesmas telas, os mesmos textos em português do Brasil, valores em real (BRL) e o mesmo visual com Tailwind CSS.

Dá para lançar receitas e despesas, editar e excluir, filtrar por mês, ver o saldo do período, acompanhar gastos por categoria, a evolução dos últimos seis meses e metas mensais com barra de progresso. Tudo fica no `localStorage`. Na primeira visita o app entra com um exemplo de seis meses.

Feito por [Gustavo Godoy](https://www.linkedin.com/in/gustavogodoy1994/), desenvolvedor front-end.

## Capturas

O mesmo mês de exemplo, em tela larga e no celular.

### Angular

| Desktop | Celular |
| --- | --- |
| ![Painel Angular no desktop](docs/screenshots/angular-desktop.png) | ![Painel Angular no celular](docs/screenshots/angular-mobile.png) |

### React

| Desktop | Celular |
| --- | --- |
| ![Painel React no desktop](docs/screenshots/react-desktop.png) | ![Painel React no celular](docs/screenshots/react-mobile.png) |

### Vue

| Desktop | Celular |
| --- | --- |
| ![Painel Vue no desktop](docs/screenshots/vue-desktop.png) | ![Painel Vue no celular](docs/screenshots/vue-mobile.png) |

## Como executar

É preciso Node.js 22. Em cada pasta:

```bash
npm install
npm start     # Angular, em http://localhost:4200
npm run dev   # React (5173) e Vue (5174)
npm test
npm run build
```

| Pasta | Servidor | Testes | Build |
| --- | --- | --- | --- |
| `angular/` | `npm start` | `npm test` (`ng test`, Vitest) | `npm run build` |
| `react/` | `npm run dev` | `npm test` | `npm run build` |
| `vue/` | `npm run dev` | `npm test` | `npm run build` |

Na raiz, `npm test` e `npm run build` rodam as três pastas em sequência. Cada uma instala as próprias dependências.

## Deploy na Vercel

Cada pasta é um projeto separado. No painel da Vercel:

1. Importe este repositório três vezes.
2. Defina **Root Directory** como `angular`, `react` ou `vue`.
3. O Node.js 22 vem do campo `engines` do `package.json`.
4. O `vercel.json` de cada pasta já define o build, a pasta de saída (`dist`) e o rewrite de SPA para `index.html`, para as rotas `/lancamentos` e `/orcamentos` funcionarem ao recarregar.

## O que as três versões fazem

- Lançamentos de receita e despesa, com descrição, valor, categoria e data.
- Edição e exclusão, com confirmação.
- Categorias fixas de receita e despesa.
- Filtro de mês, com atalho para voltar ao mês atual.
- Cartões de saldo, receitas e despesas.
- Gráfico de despesas por categoria e evolução de seis meses (Chart.js).
- Metas mensais por categoria, com barra de progresso e aviso quando o gasto passa do limite.
- Busca e filtro por tipo na lista de lançamentos.
- Persistência em `localStorage`, com dados de exemplo na primeira carga.
- Modo claro e escuro, também guardado no navegador.
- Layout responsivo: barra lateral no desktop e navegação inferior no celular.

## Angular, React e Vue

A regra de negócio mora em funções puras (`finance.ts` em cada app). A interface só muda o jeito de ligar essa regra ao framework.

| | Angular | React | Vue |
| --- | --- | --- | --- |
| Estado | Serviço `FinanceStore` com `signal`, `computed` e `effect` | Context, `useState` e `useMemo` | Pinia, setup store com `ref`, `computed` e `watch` |
| Componentes | Standalone components, templates com `@if` e `@for` | Funções TSX | Single-file components, `<script setup>` e Composition API |
| Formulários | Reactive Forms (`FormGroup` e `formControlName`) | Campos controlados | `v-model` |
| Rotas | `@angular/router` (`provideRouter`) | React Router (`createBrowserRouter`) | Vue Router (`createRouter`) |
| Testes | Vitest pelo `ng test`, em `src/app/core/finance.spec.ts` | Vitest em `src/lib/finance.spec.ts` | Vitest em `src/lib/finance.spec.ts` |

Os testes cobrem saldo, filtros, série mensal, metas, validação do formulário em português, inclusão/edição/remoção e a leitura do `localStorage`.
