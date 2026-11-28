import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';

const plansEndpointPath = import.meta.env.VITE_PLANS_ENDPOINT_PATH;
const subscriptionsEndpointPath = import.meta.env.VITE_SUBSCRIPTIONS_ENDPOINT_PATH;

/**
 * Infrastructure adapter of the Subscription & Payments Bounded Context.
 *
 * @remarks
 * Payments are processed by Stripe (hosted Checkout): the API only returns the
 * Stripe URL to go to, and the plan changes when Stripe confirms to the API.
 */
export class SubscriptionApi extends BaseApi {
  #plansEndpoint;
  #subscriptionsEndpoint;

  constructor() {
    super();
    this.#plansEndpoint = new BaseEndpoint(this, plansEndpointPath);
    this.#subscriptionsEndpoint = new BaseEndpoint(this, subscriptionsEndpointPath);
  }

  getPlans() { return this.#plansEndpoint.getAll(); }

  /** Subscription of the signed-in restaurant (Administrator only). */
  getCurrentSubscription() { return this.#subscriptionsEndpoint.getPath('current'); }

  /** What the restaurant has used of each cap of its plan (Administrator only). */
  getUsage() { return this.#subscriptionsEndpoint.getPath('usage'); }

  /**
   * Starts the card setup (free plan, no charge) or the payment (paid plan) at Stripe.
   *
   * @param {{planId: number, billingInterval: string}} choice
   * @returns {Promise<import('axios').AxiosResponse<{url: string|null}>>} a null url means the change was applied without leaving the app
   */
  createCheckoutSession(choice) { return this.#subscriptionsEndpoint.post('checkout-sessions', choice); }

  /** Stripe billing portal: change the card or cancel the plan. */
  createPortalSession() { return this.#subscriptionsEndpoint.post('portal-session'); }
}
