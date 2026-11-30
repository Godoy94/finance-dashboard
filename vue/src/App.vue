<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';
import Icon from './components/Icon.vue';
import { useFinanceStore } from './stores/finance';

const store = useFinanceStore();
const links = [
  { to: '/', label: 'Painel', icon: 'panel' },
  { to: '/lancamentos', label: 'Lançamentos', icon: 'list' },
  { to: '/orcamentos', label: 'Orçamentos', icon: 'target' },
] as const;
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>
    <aside class="sidebar">
      <RouterLink class="brand" to="/">
        <span class="logo" aria-hidden="true">A</span>
        <span>
          <strong>Aurum</strong>
          <small>Finanças pessoais</small>
        </span>
      </RouterLink>
      <nav class="side-nav" aria-label="Seções">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :active-class="link.to === '/' ? 'router-link-active' : 'nav-link-active'"
          :exact-active-class="link.to === '/' ? 'nav-link-active' : undefined"
        >
          <Icon :name="link.icon" />
          {{ link.label }}
        </RouterLink>
      </nav>
      <a class="owner" href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">
        <span class="avatar" aria-hidden="true">GG</span>
        <span>
          <strong>Gustavo Godoy</strong>
          <small>Desenvolvedor front-end</small>
        </span>
      </a>
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="topbar-start">
          <RouterLink class="brand brand-mobile" to="/">
            <span class="logo" aria-hidden="true">A</span>
            <strong>Aurum</strong>
          </RouterLink>
        </div>
        <div class="month-block">
          <div class="month-switch" role="group" aria-label="Mês exibido">
            <button type="button" class="icon-btn" aria-label="Mês anterior" @click="store.shiftMonth(-1)">
              <Icon name="chevron-left" />
            </button>
            <p class="month-label">{{ store.monthLabel }}</p>
            <button type="button" class="icon-btn" aria-label="Próximo mês" @click="store.shiftMonth(1)">
              <Icon name="chevron-right" />
            </button>
          </div>
          <button v-if="!store.showingCurrentMonth" type="button" class="text-btn" @click="store.goToCurrentMonth">Mês atual</button>
        </div>
        <div class="topbar-end">
          <button
            type="button"
            class="icon-btn"
            :aria-pressed="store.theme === 'dark'"
            :aria-label="store.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'"
            @click="store.toggleTheme"
          >
            <Icon :name="store.theme === 'dark' ? 'sun' : 'moon'" />
          </button>
        </div>
      </header>
      <main id="conteudo" class="page">
        <RouterView />
      </main>
      <p class="credit">
        Feito por
        <a href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">Gustavo Godoy</a>,
        desenvolvedor front-end.
      </p>
    </div>
    <nav class="tabbar" aria-label="Seções">
      <RouterLink
        v-for="link in links"
        :key="`tab-${link.to}`"
        :to="link.to"
        class="nav-link"
        :active-class="link.to === '/' ? 'router-link-active' : 'nav-link-active'"
        :exact-active-class="link.to === '/' ? 'nav-link-active' : undefined"
      >
        <Icon :name="link.icon" />
        {{ link.label }}
      </RouterLink>
    </nav>
  </div>
</template>
