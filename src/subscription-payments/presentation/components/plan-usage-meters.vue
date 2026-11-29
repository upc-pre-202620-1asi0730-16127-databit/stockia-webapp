<script setup>
import { useI18n } from 'vue-i18n';

/**
 * Meters of what the restaurant has used of each cap of its plan ("31 of 50
 * supplies"), so a limit never comes as a surprise.
 *
 * @remarks
 * The API is the one that blocks (402 PlanLimitReached); the meters only warn
 * from 80% and mark the cap as reached.
 */
defineProps({
  /** @type {import('vue').PropType<import('../../domain/model/plan-usage.entity.js').PlanUsage>} */
  usage: { type: Object, required: true },
});

const { t } = useI18n();
</script>

<template>
  <section class="surface-card usage-card" aria-labelledby="plan-usage-title" data-testid="plan-usage">
    <h2 id="plan-usage-title" class="usage-title">{{ t('plans.usage.title') }}</h2>
    <ul class="usage-list">
      <li v-for="{ key, meter } in usage.meters" :key="key" class="usage-item">
        <div class="usage-line">
          <span>{{ t(`plans.usage.${key}`) }}</span>
          <strong v-if="meter.isUnlimited">{{ t('plans.usage.unlimited', { used: meter.used }) }}</strong>
          <strong v-else :class="{ 'is-full': meter.isFull, 'is-near': meter.isNearLimit }">
            {{ t('plans.usage.of', { used: meter.used, limit: meter.limit }) }}
          </strong>
        </div>
        <div v-if="!meter.isUnlimited" class="usage-bar" role="progressbar" :aria-label="t(`plans.usage.${key}`)"
          aria-valuemin="0" :aria-valuemax="meter.limit" :aria-valuenow="Math.min(meter.used, meter.limit)">
          <span class="usage-fill" :class="{ 'is-full': meter.isFull, 'is-near': meter.isNearLimit }" :style="{ width: `${meter.percent}%` }" />
        </div>
        <p v-if="meter.isFull" class="usage-note is-full">{{ t('plans.usage.full') }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.usage-title { margin: 0 0 .75rem; font-size: 1.05rem; }
.usage-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem 1.5rem; }
.usage-line { display: flex; justify-content: space-between; gap: .5rem; font-size: .9rem; margin-bottom: .3rem; }
.usage-bar { height: .5rem; border-radius: 999px; background: var(--color-border, #e2e8f0); overflow: hidden; }
.usage-fill { display: block; height: 100%; border-radius: inherit; background: var(--color-success, #15803d); transition: width .3s ease; }
.usage-fill.is-near { background: var(--color-warning, #b45309); }
.usage-fill.is-full { background: var(--color-danger, #b91c1c); }
strong.is-near { color: var(--color-warning, #b45309); }
strong.is-full, .usage-note.is-full { color: var(--color-danger, #b91c1c); }
.usage-note { margin: .3rem 0 0; font-size: .8rem; }
</style>
