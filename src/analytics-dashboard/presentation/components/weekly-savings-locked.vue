<script setup>
import { useI18n } from 'vue-i18n';

/**
 * Stands in for the weekly savings card when the plan of the restaurant does
 * not include the sustainability reports (Essential). It says what is missing
 * and takes the Administrator to "Upgrade plan".
 */
const { t } = useI18n();
</script>

<template>
  <section class="surface-card savings-locked" aria-labelledby="weekly-savings-locked-title" data-testid="weekly-savings-locked">
    <span class="locked-icon" aria-hidden="true"><i class="pi pi-lock" /></span>
    <div class="locked-text">
      <h2 id="weekly-savings-locked-title">{{ t('savings.title') }}</h2>
      <p>{{ t('savings.locked') }}</p>
    </div>
    <router-link :to="{ name: 'settings-plans' }" class="locked-link">{{ t('savings.locked-action') }}</router-link>
  </section>
</template>

<style scoped>
.savings-locked { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.locked-icon { display: inline-flex; align-items: center; justify-content: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--color-accent-soft, #fef3c7); color: var(--color-accent, #b45309); }
.locked-text { flex: 1 1 16rem; }
.locked-text h2 { margin: 0 0 .25rem; }
.locked-text p { margin: 0; font-size: .9rem; }
.locked-link { font-weight: 600; }
</style>
