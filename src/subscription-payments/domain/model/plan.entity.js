import { BillingInterval } from './subscription.entity.js';
import { PlanEntitlements } from './plan-entitlements.entity.js';

/**
 * @typedef {Object} PlanProps
 * @property {number} [id]
 * @property {string} [name]
 * @property {number} [monthlyPrice] in soles (PEN)
 * @property {number} [annualPrice] in soles (PEN), already discounted by the API
 * @property {string[]} [features]
 * @property {PlanEntitlements} [entitlements] limits and capabilities of the plan
 * @property {boolean} [highlighted]
 */

/**
 * Entity of the Subscription & Payments Bounded Context: a plan of the catalog.
 */
export class Plan {
  /**
   * @param {PlanProps} [props]
   */
  constructor({ id = 0, name = '', monthlyPrice = 0, annualPrice = 0, features = [], entitlements = new PlanEntitlements(), highlighted = false } = {}) {
    this.id = id;
    this.name = name;
    this.monthlyPrice = Number(monthlyPrice);
    this.annualPrice = Number(annualPrice);
    this.features = [...features];
    this.entitlements = entitlements;
    this.highlighted = highlighted;
  }

  /** The free plan is never charged: Stripe only validates and saves the card. */
  get isFree() {
    return this.monthlyPrice === 0;
  }

  /**
   * @param {string} billingInterval a BillingInterval value
   * @returns {number} price charged each period
   */
  priceFor(billingInterval) {
    return billingInterval === BillingInterval.ANNUAL ? this.annualPrice : this.monthlyPrice;
  }

  /** Percentage saved paying the whole year at once, compared with 12 months. */
  get annualDiscountPercent() {
    const yearAtMonthlyPrice = this.monthlyPrice * 12;
    return yearAtMonthlyPrice > 0 ? Math.round((1 - this.annualPrice / yearAtMonthlyPrice) * 100) : 0;
  }
}
