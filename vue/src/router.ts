import { createRouter, createWebHistory } from 'vue-router';
import BudgetsPage from './pages/BudgetsPage.vue';
import DashboardPage from './pages/DashboardPage.vue';
import TransactionsPage from './pages/TransactionsPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: DashboardPage },
    { path: '/lancamentos', component: TransactionsPage },
    { path: '/orcamentos', component: BudgetsPage },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});
