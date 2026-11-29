/**
 * @readonly
 * @enum {string}
 */
export const SubscriptionStatus = Object.freeze({
  ACTIVE: 'ACTIVE',
  PAST_DUE: 'PAST_DUE',
  CANCELED: 'CANCELED',
  /** The card (free plan) or the payment (paid plan) is not confirmed at Stripe yet. */
  INCOMPLETE: 'INCOMPLETE',
});

/**
 * Payment provider of the subscription.
 *
 * @readonly
 * @enum {string}
 */
export const PaymentMethod = Object.freeze({
  STRIPE: 'STRIPE',
  NONE: 'NONE',
});

/**
 * How often a paid plan is charged. The annual price is discounted by the API.
 *
 * @readonly
 * @enum {string}
 */
export const BillingInterval = Object.freeze({
  MONTHLY: 'MONTHLY',
  ANNUAL: 'ANNUAL',
});

/**
 * @typedef {Object} SubscriptionProps
 * @property {number} [id]
 * @property {number} [planId]
 * @property {string} [status]
 * @property {string} [renewalDate] yyyy-mm-dd
 * @property {string} [paymentMethod]
 * @property {string} [billingInterval]
 * @property {boolean} [hasCardOnFile]
 * @property {boolean} [cancelAtPeriodEnd] the plan ends on the renewal date and is not renewed
 */

/**
 * Aggregate root of the Subscription & Payments Bounded Context: the plan the
 * restaurant is subscribed to.
 *
 * @remarks
 * The Web Application never changes a subscription by itself: Stripe confirms
 * the card or the payment to the API (webhook) and this entity only reflects
 * what the API reports.
 */
export class Subscription {
  /**
   * @param {SubscriptionProps} [props]
   */
  constructor({
    id = 0,
    planId = 0,
    status = SubscriptionStatus.ACTIVE,
    renewalDate = '',
    paymentMethod = PaymentMethod.NONE,
    billingInterval = BillingInterval.MONTHLY,
    hasCardOnFile = false,
    cancelAtPeriodEnd = false,
  } = {}) {
    this.id = id;
    this.planId = planId;
    this.status = status;
    this.renewalDate = renewalDate;
    this.paymentMethod = paymentMethod;
    this.billingInterval = billingInterval;
    this.hasCardOnFile = hasCardOnFile;
    this.cancelAtPeriodEnd = cancelAtPeriodEnd;
  }

  /** The platform is locked until Stripe confirms the card or the payment. */
  get isIncomplete() {
    return this.status === SubscriptionStatus.INCOMPLETE;
  }

  /** Is this the plan and the billing interval the restaurant pays today? */
  isOn(planId, billingInterval) {
    return this.planId === planId && this.billingInterval === billingInterval;
  }
}
