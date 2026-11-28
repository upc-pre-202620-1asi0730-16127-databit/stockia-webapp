<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useIamStore } from '../../../iam/application/iam.store.js';

/**
 * Explains why the plan blocked an action (limit reached, or a capability the
 * plan does not include) and takes the Administrator to "Upgrade plan".
 *
 * @remarks
 * The text is built from the problem the API sent (`details.feature`,
 * `details.limit`, `details.current`, `details.requiredPlan`). When the feature
 * is not one this screen knows, the message of the API is shown as is.
 */
const props = defineProps({
  /** @type {import('vue').PropType<{title: string, detail?: string, details?: Record<string, any>}|null>} */
  problem: { type: Object, default: null },
});
const emit = defineEmits(['close']);

const { t, te } = useI18n();
const router = useRouter();
const iamStore = useIamStore();

const visible = computed({
  get: () => props.problem !== null,
  set: (value) => { if (!value) emit('close'); },
});

const isLimit = computed(() => props.problem?.title === 'PlanLimitReached');

/** Name of what was blocked, in the active language; empty when this screen does not know it. */
const subject = computed(() => {
  const feature = props.problem?.details?.feature;
  const key = `plans.upgrade.${isLimit.value ? 'limits' : 'features'}.${feature}`;
  return feature && te(key) ? t(key) : '';
});

const headline = computed(() => t(isLimit.value ? 'plans.upgrade.title-limit' : 'plans.upgrade.title-feature'));

const explanation = computed(() => {
  if (!subject.value) return props.problem?.detail ?? '';
  const details = props.problem?.details ?? {};
  return isLimit.value
      ? t('plans.upgrade.limit-detail', { limit: details.limit ?? 0, resource: subject.value, current: details.current ?? 0 })
      : t('plans.upgrade.feature-detail', { feature: subject.value });
});

const action = computed(() => {
  if (!iamStore.isAdmin) return t('plans.upgrade.ask-admin');
  const plan = props.problem?.details?.requiredPlan;
  return plan ? t('plans.upgrade.upgrade-to', { plan }) : t('plans.upgrade.upgrade-generic');
});

function seePlans() {
  emit('close');
  router.push({ name: 'settings-plans' });
}
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="headline" :style="{ width: '27rem' }" :breakpoints="{ '640px': '92vw' }" data-testid="plan-upgrade-dialog">
    <div class="upgrade-body">
      <span class="upgrade-icon" aria-hidden="true"><i class="pi pi-lock" /></span>
      <p class="upgrade-detail">{{ explanation }}</p>
      <p class="upgrade-action">{{ action }}</p>
    </div>
    <template #footer>
      <pv-button :label="t('plans.upgrade.dismiss')" severity="secondary" text @click="emit('close')" />
      <pv-button v-if="iamStore.isAdmin" :label="t('plans.upgrade.see-plans')" icon="pi pi-arrow-up-right" @click="seePlans" />
    </template>
  </pv-dialog>
</template>

<style scoped>
.upgrade-body { display: flex; flex-direction: column; align-items: center; gap: .75rem; text-align: center; }
.upgrade-icon { display: inline-flex; align-items: center; justify-content: center; width: 3rem; height: 3rem; border-radius: 50%; background: var(--color-accent-soft, #fef3c7); color: var(--color-accent, #b45309); font-size: 1.25rem; }
.upgrade-detail, .upgrade-action { margin: 0; }
.upgrade-action { font-weight: 600; }
</style>
