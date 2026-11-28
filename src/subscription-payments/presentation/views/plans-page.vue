<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useSubscriptionStore } from '../../application/subscription.store.js';
import { BillingInterval } from '../../domain/model/subscription.entity.js';
import { toErrorMessage } from '../../../shared/domain/model/business-rule-error.js';
import { useMoney } from '../../../shared/presentation/composables/use-money.js';
import PageHeader from '../../../shared/presentation/components/page-header.vue';

/**
 * Plans view: choose or change the subscription plan. The card (free plan) and
 * the payment (paid plans) are collected by Stripe, outside the app.
 */
const { t, d } = useI18n();
const toast = useToast();
const { formatMoney } = useMoney();
const subscriptionStore = useSubscriptionStore();

const loading = ref(!subscriptionStore.loaded);
const processing = ref(null);
const billingInterval = ref(BillingInterval.MONTHLY);

const intervalOptions = computed(() => [
  { value: BillingInterval.MONTHLY, label: t('plans.interval.monthly') },
  { value: BillingInterval.ANNUAL, label: t('plans.interval.annual') },
]);

onMounted(async () => {
  try {
    await subscriptionStore.load();
    if (subscriptionStore.current?.billingInterval) billingInterval.value = subscriptionStore.current.billingInterval;
  } catch (error) {
    toast.add({ severity: 'error', summary: t(toErrorMessage(error, 'errors.load').code), life: 4000 });
  } finally {
    loading.value = false;
  }
});

/** Is this the plan (and billing interval) the restaurant already has confirmed? */
function isCurrent(plan) {
  const subscription = subscriptionStore.current;
  if (!subscription || subscription.isIncomplete || subscription.planId !== plan.id) return false;
  return plan.isFree || subscription.billingInterval === billingInterval.value;
}

/** Label of the button: saving the card is not a payment, a paid plan is. */
function actionLabel(plan) {
  if (plan.isFree) return t(subscriptionStore.current?.isIncomplete ? 'plans.save-card' : 'plans.switch-to-free');
  return t('plans.pay-with-stripe');
}

async function choose(plan) {
  processing.value = plan.id;
  try {
    const leaving = await subscriptionStore.startCheckout(plan, billingInterval.value);
    if (leaving) return;
    toast.add({ severity: 'success', summary: t('plans.activated', { plan: plan.name }), life: 3000 });
  } catch (error) {
    toast.add({ severity: 'error', summary: t(toErrorMessage(error, 'errors.save').code), life: 4000 });
  }
  processing.value = null;
}
</script>

<template>
  <page-header :title="t('plans.title')" :description="t('plans.description')">
    <template #actions>
      <pv-tag v-if="subscriptionStore.currentPlan && !subscriptionStore.current?.isIncomplete" severity="success"
        :value="t('plans.active', { plan: subscriptionStore.currentPlan.name })" />
    </template>
  </page-header>

  <p v-if="subscriptionStore.current?.renewalDate" class="mb-4">
    {{ t('plans.renews-on', { date: d(new Date(`${subscriptionStore.current.renewalDate}T00:00:00`), 'date') }) }}
  </p>

  <div class="interval-switch" role="group" :aria-label="t('plans.interval.label')">
    <pv-select-button v-model="billingInterval" :options="intervalOptions" option-label="label" option-value="value"
      :allow-empty="false" :disabled="processing !== null" />
  </div>

  <div v-if="loading" class="flex justify-content-center p-5" role="status" :aria-label="t('common.loading')">
    <pv-progress-spinner style="width: 40px; height: 40px" />
  </div>

  <ul v-else class="plans-grid" :aria-label="t('plans.catalog')">
    <li v-for="plan in subscriptionStore.plans" :key="plan.id">
      <article class="surface-card plan-card" :class="{ 'plan-highlighted': plan.highlighted }" :aria-labelledby="`plan-${plan.id}-name`">
        <pv-tag v-if="plan.highlighted" severity="warn" :value="t('plans.most-popular')" class="plan-tag" />
        <h2 :id="`plan-${plan.id}-name`">{{ plan.name }}</h2>
        <p class="plan-price">
          <span class="amount">{{ formatMoney(plan.priceFor(billingInterval)) }}</span>
          <span class="period">{{ billingInterval === BillingInterval.ANNUAL && !plan.isFree ? t('plans.per-year') : t('plans.per-month') }}</span>
        </p>
        <p v-if="billingInterval === BillingInterval.ANNUAL && !plan.isFree" class="plan-saving">
          {{ t('plans.annual-saving', { percent: plan.annualDiscountPercent }) }}
        </p>
        <ul class="plan-features">
          <li v-for="feature in plan.features" :key="feature"><i class="pi pi-check" aria-hidden="true" />{{ feature }}</li>
        </ul>
        <pv-tag v-if="isCurrent(plan)" severity="success" :value="t('plans.current')" class="align-self-start mb-2" />
        <p v-if="plan.isFree" class="form-hint mb-2">{{ t('plans.free-card-note') }}</p>
        <div class="plan-actions">
          <pv-button :label="actionLabel(plan)" icon="pi pi-credit-card"
            :loading="processing === plan.id" :disabled="processing !== null || isCurrent(plan)"
            :aria-label="t('plans.choose-plan', { plan: plan.name })" @click="choose(plan)" />
        </div>
      </article>
    </li>
  </ul>
  <p class="form-hint mt-3">{{ t('plans.stripe-note') }}</p>
</template>

<style scoped>
.plans-grid {
  list-style: none;
  margin: 0;
  padding: .75rem 0 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
}
.plan-card { position: relative; display: flex; flex-direction: column; height: 100%; }
.plan-highlighted { border-color: var(--color-accent); box-shadow: var(--shadow-md); }
.plan-tag { position: absolute; top: -12px; right: 1rem; }
.interval-switch { margin: 0 0 1rem; }
.plan-price { margin: .25rem 0 .25rem; }
.plan-saving { margin: 0 0 1rem; color: var(--color-success); font-size: .85rem; font-weight: 600; }
.plan-price .amount { font-size: 2rem; font-weight: 800; color: var(--color-primary-dark); }
.plan-price .period { color: var(--color-muted); margin-left: .25rem; }
.plan-features { list-style: none; padding: 0; margin: 0 0 1.25rem; display: flex; flex-direction: column; gap: .5rem; flex: 1; }
.plan-features li { font-size: .9rem; color: var(--color-text); display: flex; gap: .5rem; align-items: baseline; }
.plan-features .pi { color: var(--color-success); font-size: .8rem; }
.plan-actions { display: flex; flex-direction: column; gap: .5rem; }
</style>
