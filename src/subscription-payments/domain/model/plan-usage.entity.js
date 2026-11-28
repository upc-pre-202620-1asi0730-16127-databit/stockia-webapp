/**
 * What the restaurant has used of one capped quantity. A `null` limit means
 * the plan does not cap it.
 */
export class UsageMeter {
  /**
   * @param {{used?: number, limit?: number|null}} [props]
   */
  constructor({ used = 0, limit = null } = {}) {
    this.used = used;
    this.limit = limit;
  }

  get isUnlimited() {
    return this.limit === null;
  }

  /** No more can be added (the API answers 402 PlanLimitReached from here). */
  get isFull() {
    return this.limit !== null && this.used >= this.limit;
  }

  /** From 80% of the cap the meter warns before the API blocks. */
  get isNearLimit() {
    return this.limit !== null && this.limit > 0 && !this.isFull && this.used / this.limit >= 0.8;
  }

  /** @returns {number} 0 to 100, for a progress bar (an unlimited meter shows 0) */
  get percent() {
    if (this.limit === null) return 0;
    if (this.limit === 0) return 100;
    return Math.min(100, Math.round((this.used / this.limit) * 100));
  }
}

/**
 * Value object of the Subscription & Payments Bounded Context: how much of each
 * cap of the plan the restaurant has used. The monthly meters restart each month.
 */
export class PlanUsage {
  /**
   * @param {{users?: UsageMeter, inventoryItems?: UsageMeter, recipes?: UsageMeter, salesThisMonth?: UsageMeter, forecastsThisMonth?: UsageMeter}} [props]
   */
  constructor({
    users = new UsageMeter(),
    inventoryItems = new UsageMeter(),
    recipes = new UsageMeter(),
    salesThisMonth = new UsageMeter(),
    forecastsThisMonth = new UsageMeter(),
  } = {}) {
    this.users = users;
    this.inventoryItems = inventoryItems;
    this.recipes = recipes;
    this.salesThisMonth = salesThisMonth;
    this.forecastsThisMonth = forecastsThisMonth;
  }

  /** @returns {{key: string, meter: UsageMeter}[]} the meters in the order the screens show them */
  get meters() {
    return [
      { key: 'users', meter: this.users },
      { key: 'inventoryItems', meter: this.inventoryItems },
      { key: 'recipes', meter: this.recipes },
      { key: 'salesThisMonth', meter: this.salesThisMonth },
      { key: 'forecastsThisMonth', meter: this.forecastsThisMonth },
    ];
  }
}
