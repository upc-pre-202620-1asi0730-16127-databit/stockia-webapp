import { defineStore } from 'pinia';
import { ref } from 'vue';
import { AnalyticsDashboardApi } from '../infrastructure/analytics-dashboard-api.js';
import { WeeklySavingsAssembler } from '../infrastructure/weekly-savings.assembler.js';
import { problemOf } from '../../shared/infrastructure/api-error.js';

const analyticsDashboardApi = new AnalyticsDashboardApi();

/**
 * Application layer of the Analytics & Dashboard Bounded Context. The KPIs
 * of the dashboard come from the stores of the other contexts; the weekly
 * savings are calculated by the API (Administrator only).
 */
export const useAnalyticsDashboardStore = defineStore('analytics-dashboard', () => {
    /** @type {import('vue').Ref<import('../domain/model/weekly-savings.entity.js').WeeklySavings|null>} */
    const weeklySavings = ref(null);
    /** The plan of the restaurant does not include the sustainability reports (weekly savings). */
    const weeklySavingsLocked = ref(false);

    async function loadWeeklySavings() {
        try {
            const { data } = await analyticsDashboardApi.getWeeklySavings();
            weeklySavings.value = WeeklySavingsAssembler.toEntityFromResource(data);
            weeklySavingsLocked.value = false;
        } catch (error) {
            // A locked feature is not a failure: the dashboard shows what the plan is missing.
            if (problemOf(error)?.title !== 'FeatureNotInPlan') throw error;
            weeklySavings.value = null;
            weeklySavingsLocked.value = true;
        }
    }

    return { weeklySavings, weeklySavingsLocked, loadWeeklySavings };
});