import { Routes } from '@angular/router';
import { BudgetsPage } from './pages/budgets';
import { DashboardPage } from './pages/dashboard';
import { TransactionsPage } from './pages/transactions';

export const routes: Routes = [
  { path: '', component: DashboardPage },
  { path: 'lancamentos', component: TransactionsPage },
  { path: 'orcamentos', component: BudgetsPage },
  { path: '**', redirectTo: '' },
];
