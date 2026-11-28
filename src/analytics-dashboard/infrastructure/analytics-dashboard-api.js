import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';

const dashboardEndpointPath = import.meta.env.VITE_DASHBOARD_ENDPOINT_PATH ?? '/dashboard';

export class AnalyticsDashboardApi extends BaseApi {
    #dashboardEndpoint;

    constructor() {
        super();
        this.#dashboardEndpoint = new BaseEndpoint(this, dashboardEndpointPath);
    }

    /** A plan without sustainability reports answers 402: the card explains it, so no upgrade dialog on top. */
    getWeeklySavings() { return this.#dashboardEndpoint.getPath('weekly-savings', { silentPlanErrors: true }); }
}