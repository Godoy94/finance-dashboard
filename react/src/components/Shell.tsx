import { Link, NavLink, Outlet } from 'react-router-dom';
import { useFinance } from '../state/FinanceContext';
import { Icon, type IconName } from './Icon';

const links: Array<{ to: string; label: string; icon: IconName; end: boolean }> = [
  { to: '/', label: 'Painel', icon: 'panel', end: true },
  { to: '/lancamentos', label: 'Lançamentos', icon: 'list', end: false },
  { to: '/orcamentos', label: 'Orçamentos', icon: 'target', end: false },
];

function NavItem({ to, label, icon, end }: { to: string; label: string; icon: IconName; end: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}>
      <Icon name={icon} />
      {label}
    </NavLink>
  );
}

export function Shell() {
  const store = useFinance();
  const dark = store.theme === 'dark';

  return (
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="logo" aria-hidden="true">
            A
          </span>
          <span>
            <strong>Aurum</strong>
            <small>Finanças pessoais</small>
          </span>
        </Link>
        <nav className="side-nav" aria-label="Seções">
          {links.map((link) => (
            <NavItem key={link.to} {...link} />
          ))}
        </nav>
        <a className="owner" href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">
          <span className="avatar" aria-hidden="true">
            GG
          </span>
          <span>
            <strong>Gustavo Godoy</strong>
            <small>Desenvolvedor front-end</small>
          </span>
        </a>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-start">
            <Link className="brand brand-mobile" to="/">
              <span className="logo" aria-hidden="true">
                A
              </span>
              <strong>Aurum</strong>
            </Link>
          </div>
          <div className="month-block">
            <div className="month-switch" role="group" aria-label="Mês exibido">
              <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => store.shiftMonth(-1)}>
                <Icon name="chevron-left" />
              </button>
              <p className="month-label">{store.monthLabel}</p>
              <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => store.shiftMonth(1)}>
                <Icon name="chevron-right" />
              </button>
            </div>
            {store.showingCurrentMonth ? null : (
              <button type="button" className="text-btn" onClick={store.goToCurrentMonth}>
                Mês atual
              </button>
            )}
          </div>
          <div className="topbar-end">
            <button
              type="button"
              className="icon-btn"
              aria-pressed={dark}
              aria-label={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
              onClick={store.toggleTheme}
            >
              <Icon name={dark ? 'sun' : 'moon'} />
            </button>
          </div>
        </header>
        <main className="page" id="conteudo">
          <Outlet />
        </main>
        <p className="credit">
          Feito por{' '}
          <a href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">
            Gustavo Godoy
          </a>
          , desenvolvedor front-end.
        </p>
      </div>
      <nav className="tabbar" aria-label="Seções">
        {links.map((link) => (
          <NavItem key={link.to} {...link} />
        ))}
      </nav>
    </div>
  );
}
