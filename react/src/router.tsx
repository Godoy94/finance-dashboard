import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Shell } from './components/Shell';
import { BudgetsPage } from './pages/BudgetsPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';

export const routes = [
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'lancamentos', element: <TransactionsPage /> },
      { path: 'orcamentos', element: <BudgetsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
