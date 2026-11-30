import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icon } from './icon';
import { FinanceStore } from './state/finance-store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(FinanceStore);
  protected readonly links = [
    { path: '/', label: 'Painel', icon: 'panel', exact: true },
    { path: '/lancamentos', label: 'Lançamentos', icon: 'list', exact: false },
    { path: '/orcamentos', label: 'Orçamentos', icon: 'target', exact: false },
  ] as const;
}
