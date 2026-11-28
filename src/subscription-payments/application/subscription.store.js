import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { SubscriptionApi } from '../infrastructure/subscription-api.js';
import { PlanAssembler, PlanUsageAssembler, SubscriptionAssembler } from '../infrastructure/subscription.assembler.js';
import { Plan } from '../domain/model/plan.entity.js';
import { BillingInterval } from '../domain/model/subscription.entity.js';
import { toBusinessRuleError } from '../../shared/infrastructure/api-error.js';

const subscriptionApi = new SubscriptionApi();

/** API error codes (problem title) → i18n keys of this context. */
const BILLING_ERRORS = {
  PlanNotFound: 'plans.errors.plan-not-found',
  SubscriptionNotFound: 'plans.errors.subscription-not-found',
  AlreadyOnPlan: 'plans.errors.already-on-plan',
  CardNotLinked: 'plans.errors.card-not-linked',
  PaymentGatewayNotConfigured: 'plans.errors.gateway-unavailable',
  PaymentGatewayError: 'plans.errors.gateway-error',
};

/** How often (ms) and how many times the subscription is read while waiting for Stripe to confirm. */
const CONFIRMATION_DELAY_MS = 2000;
const CONFIRMATION_ATTEMPTS = 10;

/** Session key holding the plan the user left the app to pay, to confirm it when Stripe sends them back. */
const PENDING_CHECKOUT_KEY = 'stockia:pending-checkout';

/** @param {number} ms */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Leaves the app for a page of Stripe (hosted Checkout or billing portal). */
function redirectTo(url) {
  window.location.assign(url);
}

/** @returns {{planId: number, billingInterval: string}|null} */
function readPendingCheckout() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_CHECKOUT_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/**
 * Application layer of the Subscription & Payments Bounded Context.
 *
 * @remarks
 * The card (free plan) and the payments (paid plans) are collected by Stripe,
 * outside the Web Application. This store only asks the API for the Stripe URL
 * and, when the user comes back, reads the subscription until the API reports
 * that Stripe confirmed it: the redirect back is not a proof of payment.
 */
export const useSubscriptionStore = defineStore('subscription', () => {
  /** @type {import('vue').Ref<Plan[]>} */
  const plans = ref([]);
  /** @type {import('vue').Ref<Subscription|null>} */
  const current = ref(null);
  /** @type {import('vue').Ref<import('../domain/model/plan-usage.entity.js').PlanUsage|null>} */
  const usage = ref(null);
  const loaded = ref(false);

  const currentPlan = computed(() => plans.value.find((plan) => plan.id === current.value?.planId) ?? null);

  async function load() {
    const [plansResponse, subscriptionResponse] = await Promise.all([
      subscriptionApi.getPlans(),
      subscriptionApi.getCurrentSubscription().catch((error) => (error?.response?.status === 404 ? { data: null } : Promise.reject(error))),
    ]);
    plans.value = PlanAssembler.toEntitiesFromResponse(plansResponse);
    current.value = subscriptionResponse.data ? SubscriptionAssembler.toEntityFromResource(subscriptionResponse.data) : null;
    loaded.value = true;
  }

  /** What the restaurant has used of each cap of its plan (the meters of "Upgrade plan"). */
  async function loadUsage() {
    const { data } = await subscriptionApi.getUsage();
    usage.value = PlanUsageAssembler.toEntityFromResource(data);
  }

  /**
   * Sends the user to Stripe to pay a plan, or to save the card when the plan is free.
   *
   * @param {Plan} plan
   * @param {string} [billingInterval] a BillingInterval value
   * @returns {Promise<boolean>} true when the browser is leaving for Stripe; false when the change was applied in place
   */
  async function startCheckout(plan, billingInterval = BillingInterval.MONTHLY) {
    try {
      const { data } = await subscriptionApi.createCheckoutSession({ planId: plan.id, billingInterval });
      if (data.url) {
        sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify({ planId: plan.id, billingInterval }));
        redirectTo(data.url);
        return true;
      }
      await load();
      return false;
    } catch (error) {
      throw toBusinessRuleError(error, BILLING_ERRORS);
    }
  }

  /**
   * Sends the user to Stripe to save the card of the plan they already have
   * (the free plan after sign-up). Stripe validates it without charging.
   *
   * @returns {Promise<boolean>} true when the browser is leaving for Stripe
   */
  async function startCardSetup() {
    if (!loaded.value) await load();
    const plan = currentPlan.value ?? plans.value.find((candidate) => candidate.isFree);
    if (!plan) return false;
    return startCheckout(plan, current.value?.billingInterval ?? BillingInterval.MONTHLY);
  }

  /** Opens the Stripe billing portal (change the card or cancel the plan). */
  async function openBillingPortal() {
    try {
      const { data } = await subscriptionApi.createPortalSession();
      if (data.url) redirectTo(data.url);
    } catch (error) {
      throw toBusinessRuleError(error, BILLING_ERRORS);
    }
  }

  /**
   * Reads the subscription again until `isConfirmed` accepts it. Stripe tells the
   * API through a webhook that can take a few seconds after the user comes back.
   *
   * @param {(subscription: Subscription|null) => boolean} isConfirmed
   * @returns {Promise<boolean>} false when Stripe had not confirmed after the last attempt
   */
  async function waitForConfirmation(isConfirmed) {
    for (let attempt = 0; attempt < CONFIRMATION_ATTEMPTS; attempt += 1) {
      await load();
      if (isConfirmed(current.value)) return true;
      await wait(CONFIRMATION_DELAY_MS);
    }
    return false;
  }

  /**
   * The user came back from Stripe: waits until the API reports the plan they left to pay
   * (or, without a remembered plan, a subscription that is no longer incomplete).
   *
   * @returns {Promise<boolean>} false when Stripe had not confirmed yet
   */
  async function confirmCheckoutReturn() {
    const expected = readPendingCheckout();
    const confirmed = await waitForConfirmation((subscription) => {
      if (!subscription || subscription.isIncomplete) return false;
      return expected ? subscription.isOn(expected.planId, expected.billingInterval) : subscription.hasCardOnFile;
    });
    if (confirmed) sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    return confirmed;
  }

  /** The user cancelled at Stripe: forget the plan they were paying. */
  function discardPendingCheckout() {
    sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
  }

  return {
    plans, current, usage, loaded, currentPlan, load, loadUsage, startCheckout, startCardSetup, openBillingPortal, waitForConfirmation,
    confirmCheckoutReturn, discardPendingCheckout,
  };
});
