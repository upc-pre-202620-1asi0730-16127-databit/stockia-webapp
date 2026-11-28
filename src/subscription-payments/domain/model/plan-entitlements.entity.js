/**
 * What a plan allows. A `null` cap means the plan does not limit it.
 *
 * @typedef {Object} PlanEntitlementsProps
 * @property {number|null} [maxUsers]
 * @property {number|null} [maxInventoryItems]
 * @property {number|null} [maxRecipes]
 * @property {number|null} [maxSalesPerMonth]
 * @property {number|null} [maxForecastsPerMonth]
 * @property {boolean} [purchaseRecommendations]
 * @property {boolean} [menuRecommendations]
 * @property {boolean} [sustainabilityReports]
 * @property {string[]} [alertChannels] codes: APP, EMAIL, WHATSAPP
 * @property {boolean} [realtimeCriticalAlerts]
 * @property {boolean} [automation]
 * @property {boolean} [externalIntegrations]
 * @property {boolean} [prioritySupport]
 */

/**
 * Value object of the Subscription & Payments Bounded Context: the limits and
 * the capabilities of a plan, as the API reports them.
 *
 * @remarks
 * The API is the one that blocks (402); this object only lets the screens
 * explain a plan, show the meters and avoid offering what it does not include.
 */
export class PlanEntitlements {
  /**
   * @param {PlanEntitlementsProps} [props]
   */
  constructor({
    maxUsers = null,
    maxInventoryItems = null,
    maxRecipes = null,
    maxSalesPerMonth = null,
    maxForecastsPerMonth = null,
    purchaseRecommendations = false,
    menuRecommendations = false,
    sustainabilityReports = false,
    alertChannels = [],
    realtimeCriticalAlerts = false,
    automation = false,
    externalIntegrations = false,
    prioritySupport = false,
  } = {}) {
    this.maxUsers = maxUsers;
    this.maxInventoryItems = maxInventoryItems;
    this.maxRecipes = maxRecipes;
    this.maxSalesPerMonth = maxSalesPerMonth;
    this.maxForecastsPerMonth = maxForecastsPerMonth;
    this.purchaseRecommendations = purchaseRecommendations;
    this.menuRecommendations = menuRecommendations;
    this.sustainabilityReports = sustainabilityReports;
    this.alertChannels = [...alertChannels];
    this.realtimeCriticalAlerts = realtimeCriticalAlerts;
    this.automation = automation;
    this.externalIntegrations = externalIntegrations;
    this.prioritySupport = prioritySupport;
  }
}
