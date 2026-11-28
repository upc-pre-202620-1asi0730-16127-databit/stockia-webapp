import { Plan } from '../domain/model/plan.entity.js';
import { PlanEntitlements } from '../domain/model/plan-entitlements.entity.js';
import { PlanUsage, UsageMeter } from '../domain/model/plan-usage.entity.js';
import { Subscription } from '../domain/model/subscription.entity.js';

/**
 * Maps plan resources of the API into domain entities.
 */
export class PlanAssembler {
  /** @param {Object} resource @returns {Plan} */
  static toEntityFromResource(resource) {
    return new Plan({ ...resource, features: resource.features ?? [], entitlements: new PlanEntitlements(resource.entitlements ?? {}) });
  }

  /** @param {import('axios').AxiosResponse<Object[]>} response @returns {Plan[]} */
  static toEntitiesFromResponse(response) {
    return (response.data ?? []).map((resource) => this.toEntityFromResource(resource));
  }
}

/**
 * Maps subscription resources of the API into domain entities and back.
 */
export class SubscriptionAssembler {
  /** @param {Object} resource @returns {Subscription} */
  static toEntityFromResource(resource) {
    return new Subscription({ ...resource });
  }

  /** @param {import('axios').AxiosResponse<Object[]>} response @returns {Subscription[]} */
  static toEntitiesFromResponse(response) {
    return (response.data ?? []).map((resource) => this.toEntityFromResource(resource));
  }

  /** @param {Subscription} entity @returns {Object} */
  static toResourceFromEntity(entity) {
    return {
      id: entity.id,
      planId: entity.planId,
      status: entity.status,
      renewalDate: entity.renewalDate,
      paymentMethod: entity.paymentMethod,
      billingInterval: entity.billingInterval,
      hasCardOnFile: entity.hasCardOnFile,
      cancelAtPeriodEnd: entity.cancelAtPeriodEnd,
    };
  }
}

/**
 * Maps the usage resource of the API (what was used of each plan cap) into a value object.
 */
export class PlanUsageAssembler {
  /** @param {Object} resource @returns {PlanUsage} */
  static toEntityFromResource(resource) {
    const meter = (value) => new UsageMeter({ used: value?.used ?? 0, limit: value?.limit ?? null });
    return new PlanUsage({
      users: meter(resource?.users),
      inventoryItems: meter(resource?.inventoryItems),
      recipes: meter(resource?.recipes),
      salesThisMonth: meter(resource?.salesThisMonth),
      forecastsThisMonth: meter(resource?.forecastsThisMonth),
    });
  }
}
