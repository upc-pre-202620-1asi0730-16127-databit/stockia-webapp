<script setup>
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import LanguageSwitcher from '../components/language-switcher.vue';

/**
 * Terms and Conditions & Privacy Policy view, linked from the sign-up form.
 */
const { t } = useI18n();
const router = useRouter();

function goBack() {
  if (window.history.length > 1) router.back();
  else router.push({ name: 'sign-up' });
}

function acceptAndReturn() {
  router.push({ name: 'sign-up', query: { acceptedTerms: '1' } });
}
</script>

<template>
  <main id="main-content" class="terms-page" tabindex="-1">
    <div class="terms-topbar">
      <pv-button icon="pi pi-arrow-left" :label="t('terms.back')" severity="secondary" text @click="goBack" />
      <language-switcher />
    </div>

    <pv-card class="terms-card">
      <template #title>
        <h1 class="terms-title">{{ t('terms.title') }}</h1>
      </template>
      <template #subtitle>{{ t('terms.updated') }}</template>
      <template #content>
        <div class="terms-sections">
          <section>
            <h2>{{ t('terms.sections.service.title') }}</h2>
            <p>{{ t('terms.sections.service.body') }}</p>
          </section>
          <section>
            <h2>{{ t('terms.sections.data.title') }}</h2>
            <p>{{ t('terms.sections.data.body') }}</p>
          </section>
          <section>
            <h2>{{ t('terms.sections.billing.title') }}</h2>
            <p>{{ t('terms.sections.billing.body') }}</p>
          </section>
        </div>

        <div class="terms-actions">
          <pv-button :label="t('terms.back')" severity="secondary" outlined icon="pi pi-arrow-left" @click="goBack" />
          <pv-button :label="t('terms.accept')" icon="pi pi-check" @click="acceptAndReturn" />
        </div>
      </template>
    </pv-card>
  </main>
</template>

<style scoped>
.terms-page {
  min-height: 100vh;
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem 1rem 3rem;
  outline: none;
}

.terms-topbar {
  width: 100%;
  max-width: 760px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.terms-card {
  width: 100%;
  max-width: 760px;
}

.terms-title {
  font-size: 1.5rem;
  margin: 0;
}

.terms-sections {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-top: .5rem;
}

.terms-sections h2 {
  font-size: 1.05rem;
  margin: 0 0 .35rem;
}

.terms-sections p {
  margin: 0;
  line-height: 1.6;
  font-size: .94rem;
}

.terms-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: .75rem;
  margin-top: 2rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--surface-border, #e5e7eb);
}
</style>
