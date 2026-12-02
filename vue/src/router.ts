import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import BudgetsPage from './pages/BudgetsPage.vue';
import DashboardPage from './pages/DashboardPage.vue';
import TransactionsPage from './pages/TransactionsPage.vue';

export const routes: RouteRecordRaw[] = [
  { path: '/', component: DashboardPage },
  { path: '/lancamentos', component: TransactionsPage },
  { path: '/orcamentos', component: BudgetsPage },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
