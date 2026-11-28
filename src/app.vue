<script setup>
import { onBeforeUnmount, onMounted, watch, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { drainNotifications, notificationQueue, notify } from './shared/application/notifications.js';
import { SESSION_EXPIRED_EVENT, SUBSCRIPTION_REQUIRED_EVENT } from './shared/infrastructure/base-api.js';
import { useIamStore } from './iam/application/iam.store.js';
import { useSubscriptionStore } from './subscription-payments/application/subscription.store.js';

const { locale, t } = useI18n();
const toast = useToast();
const router = useRouter();
const iamStore = useIamStore();
const subscriptionStore = useSubscriptionStore();

/** Several requests can fail together: only the first one sends the user to Stripe. */
let goingToStripe = false;
/** An Employee's every blocked request raises the event: tell them once, not once per request. */
const EMPLOYEE_NOTICE_GAP_MS = 15000;
let lastEmployeeNotice = 0;

/** The API rejected the token: sign the user out and send them to sign-in. */
function onSessionExpired() {
  if (!iamStore.isAuthenticated) return;
  iamStore.signOut();
  notify({ severity: 'warn', summary: 'access.session-expired', detail: 'access.session-required-detail' });
  router.push({ name: 'sign-in', query: { redirect: router.currentRoute.value.fullPath } });
}

/**
 * The subscription is incomplete (the card or the payment is not confirmed at
 * Stripe yet) and the API locked the platform. The Administrator goes straight
 * to Stripe to save the card (no charge on the free plan); an Employee cannot,
 * so they are told to ask the Administrator. The plans page is left alone: it is
 * where the user comes back to while Stripe confirms.
 */
async function onSubscriptionRequired() {
  if (!iamStore.isAuthenticated || goingToStripe || router.currentRoute.value.name === 'settings-plans') return;
  if (!iamStore.isAdmin) {
    if (Date.now() - lastEmployeeNotice < EMPLOYEE_NOTICE_GAP_MS) return;
    lastEmployeeNotice = Date.now();
    notify({ severity: 'warn', summary: 'plans.required.employee', detail: 'plans.required.employee-detail' });
    return;
  }
  goingToStripe = true;
  notify({ severity: 'info', summary: 'plans.required.title', detail: 'plans.required.detail' });
  try {
    if (await subscriptionStore.startCardSetup()) return;
    router.push({ name: 'settings-plans' });
  } catch {
    notify({ severity: 'error', summary: 'plans.required.failed' });
    router.push({ name: 'settings-plans' });
  }
  goingToStripe = false;
}

onMounted(() => {
  window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  window.addEventListener(SUBSCRIPTION_REQUIRED_EVENT, onSubscriptionRequired);
});
onBeforeUnmount(() => {
  window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  window.removeEventListener(SUBSCRIPTION_REQUIRED_EVENT, onSubscriptionRequired);
});

watchEffect(() => {
  document.documentElement.lang = locale.value;
  document.title = t('app.document-title');
});

watch(
    () => notificationQueue.items.length,
    (length) => {
      if (length === 0) return;
      for (const notification of drainNotifications()) {
        toast.add({
          severity: notification.severity,
          summary: t(notification.summary, notification.params ?? {}),
          detail: notification.detail ? t(notification.detail, notification.params ?? {}) : undefined,
          life: 4500,
        });
      }
    },
    { immediate: true },
);

import Layout from "./shared/presentation/components/layout.vue";
</script>

<template>
  <a class="skip-link" href="#main-content">{{ t('app.skip-to-content') }}</a>
  <router-view />
  <pv-toast position="top-right" />
  <!-- Confirmation dialog with a highlighted icon, the item name and a warning line. -->
  <pv-confirm-dialog class="stockia-confirm" :breakpoints="{ '640px': '92vw' }" :style="{ width: '27rem' }">
    <template #message="{ message }">
      <div class="confirm-body">
        <span class="confirm-icon" :class="`is-${message.tone ?? 'danger'}`" aria-hidden="true">
          <i :class="message.icon ?? 'pi pi-trash'" />
        </span>
        <p class="confirm-message">{{ message.message }}</p>
        <p v-if="message.itemName" class="confirm-item">
          <i class="pi pi-box" aria-hidden="true" />
          <strong>{{ message.itemName }}</strong>
        </p>
        <p v-if="message.detail" class="confirm-detail">{{ message.detail }}</p>
      </div>
    </template>
  </pv-confirm-dialog>
</template>
