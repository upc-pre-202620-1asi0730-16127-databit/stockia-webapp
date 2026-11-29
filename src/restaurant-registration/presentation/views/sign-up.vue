<script setup>
import { computed, nextTick, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useRestaurantRegistrationStore } from '../../application/restaurant-registration.store.js';
import { useSubscriptionStore } from '../../../subscription-payments/application/subscription.store.js';
import { toErrorMessage } from '../../../shared/domain/model/business-rule-error.js';
import { PASSWORD_MIN_LENGTH, accepted, email, matches, minLength, required, strongPassword, validate } from '../../../shared/presentation/validation.js';
import Checkbox from 'primevue/checkbox';
import AuthLayout from '../../../iam/presentation/components/auth-layout.vue';
import FormField from '../../../shared/presentation/components/form-field.vue';
import PasswordInput from '../../../shared/presentation/components/password-input.vue';

/**
 * Sign-up view: the restaurant owner creates the account and becomes the
 * first Administrator of the team.
 *
 * @remarks
 * Every field is mandatory. The password needs at least 8 characters with
 * letters and numbers and must be typed twice. Invalid fields raise a toast and
 * the focus moves to the first one.
 */
const { t } = useI18n();
const router = useRouter();
const toast = useToast();
const restaurantRegistrationStore = useRestaurantRegistrationStore();
const subscriptionStore = useSubscriptionStore();

const FIELD_IDS = {
  fullName: 'sign-up-full-name',
  restaurantName: 'sign-up-restaurant',
  email: 'sign-up-email',
  password: 'sign-up-password',
  confirmPassword: 'sign-up-confirm-password',
  acceptedTerms: 'sign-up-terms',
};

const form = reactive({ fullName: '', restaurantName: '', email: '', password: '', confirmPassword: '', acceptedTerms: false });
const submitted = ref(false);
const loading = ref(false);
const errorMessage = ref(null);
const termsVisible = ref(false);

const errors = computed(() => (submitted.value
  ? validate(form, {
    fullName: [required, minLength(3)],
    restaurantName: [required, minLength(2)],
    email: [email],
    password: [strongPassword],
    confirmPassword: [required, matches(() => form.password)],
    acceptedTerms: [accepted()],
  })
  : {}));
const highlights = computed(() => [t('auth.highlights.admin-role'), t('auth.highlights.invite-team'), t('auth.highlights.free-plan')]);

async function submit() {
  submitted.value = true;
  errorMessage.value = null;
  const fieldErrors = errors.value;
  const firstField = Object.keys(FIELD_IDS).find((field) => fieldErrors[field]);
  if (firstField) {
    const first = fieldErrors[firstField];
    toast.add({ severity: 'error', summary: t('auth.errors.check-fields'), detail: t(first.code, first.params ?? {}), life: 4500 });
    await nextTick();
    document.getElementById(FIELD_IDS[firstField])?.focus();
    return;
  }
  loading.value = true;
  try {
    await restaurantRegistrationStore.register(form);
    toast.add({ severity: 'success', summary: t('auth.sign-up.welcome', { name: form.fullName.trim() }), life: 3000 });
    await saveCardAtStripe();
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'auth.sign-up.error');
    toast.add({ severity: 'error', summary: t('auth.errors.sign-up-failed'), detail: t(errorMessage.value.code, errorMessage.value.params), life: 5000 });
  } finally {
    loading.value = false;
  }
}

/**
 * The new restaurant starts on the Essential plan, which is never charged but
 * needs a card to validate the account. Right after registering the user goes
 * to Stripe to save it; if Stripe cannot be opened, the plans page offers it again.
 */
async function saveCardAtStripe() {
  try {
    if (await subscriptionStore.startCardSetup()) return;
  } catch {
    toast.add({ severity: 'warn', summary: t('plans.required.failed'), life: 5000 });
    router.push({ name: 'settings-plans' });
    return;
  }
  router.push({ name: 'dashboard' });
}
</script>

<template>
  <auth-layout :headline="t('auth.sign-up.headline')" :description="t('auth.sign-up.description')" :highlights="highlights">
    <pv-card class="auth-card">
      <template #title><h1 class="auth-title">{{ t('auth.sign-up.title') }}</h1></template>
      <template #subtitle>{{ t('auth.sign-up.subtitle') }}</template>
      <template #content>
        <form novalidate :aria-label="t('auth.sign-up.title')" @submit.prevent="submit">
          <p class="required-legend">{{ t('fields.required-legend') }}</p>
          <pv-message v-if="errorMessage" severity="error" class="mb-3" role="alert">{{ t(errorMessage.code, errorMessage.params) }}</pv-message>

          <form-field :id="FIELD_IDS.fullName" :label="t('fields.full-name')" :error="errors.fullName" required>
            <template #default="{ id, describedBy, invalid }">
              <pv-input-text :id="id" v-model="form.fullName" autocomplete="name" :placeholder="t('placeholders.full-name')"
                :invalid="invalid" :aria-invalid="invalid" :aria-describedby="describedBy" aria-required="true" />
            </template>
          </form-field>

          <form-field :id="FIELD_IDS.restaurantName" :label="t('fields.restaurant-name')" :error="errors.restaurantName" required>
            <template #default="{ id, describedBy, invalid }">
              <pv-input-text :id="id" v-model="form.restaurantName" autocomplete="organization" :placeholder="t('placeholders.restaurant-name')"
                :invalid="invalid" :aria-invalid="invalid" :aria-describedby="describedBy" aria-required="true" />
            </template>
          </form-field>

          <form-field :id="FIELD_IDS.email" :label="t('fields.email')" :error="errors.email" required>
            <template #default="{ id, describedBy, invalid }">
              <pv-input-text :id="id" v-model="form.email" type="email" autocomplete="email" :placeholder="t('placeholders.email')"
                :invalid="invalid" :aria-invalid="invalid" :aria-describedby="describedBy" aria-required="true" />
            </template>
          </form-field>

          <form-field :id="FIELD_IDS.password" :label="t('fields.password')" :error="errors.password"
            :hint="t('auth.password-rule', { min: PASSWORD_MIN_LENGTH })" required>
            <template #default="{ id, describedBy, invalid }">
              <password-input :id="id" v-model="form.password" autocomplete="new-password" :invalid="invalid" :described-by="describedBy" required />
            </template>
          </form-field>

          <form-field :id="FIELD_IDS.confirmPassword" :label="t('fields.confirm-password')" :error="errors.confirmPassword" required>
            <template #default="{ id, describedBy, invalid }">
              <password-input :id="id" v-model="form.confirmPassword" autocomplete="new-password" :invalid="invalid" :described-by="describedBy" required />
            </template>
          </form-field>

          <div class="form-field terms-field">
            <div class="terms-row">
              <Checkbox :input-id="FIELD_IDS.acceptedTerms" v-model="form.acceptedTerms" binary
                :invalid="Boolean(errors.acceptedTerms)" :aria-invalid="Boolean(errors.acceptedTerms)"
                :aria-describedby="errors.acceptedTerms ? `${FIELD_IDS.acceptedTerms}-error` : undefined" aria-required="true" />
              <label :for="FIELD_IDS.acceptedTerms" class="terms-label">
                {{ t('auth.sign-up.terms-prefix') }}<button type="button" class="terms-link" @click="termsVisible = true">{{ t('auth.sign-up.terms-link') }}</button>{{ t('auth.sign-up.terms-and') }}<button type="button" class="terms-link" @click="termsVisible = true">{{ t('auth.sign-up.privacy-link') }}</button><span class="required-mark" aria-hidden="true"> *</span>
              </label>
            </div>
            <p v-if="errors.acceptedTerms" :id="`${FIELD_IDS.acceptedTerms}-error`" class="form-error">
              <i class="pi pi-exclamation-circle" aria-hidden="true" /> {{ t(errors.acceptedTerms.code, errors.acceptedTerms.params ?? {}) }}
            </p>
          </div>

          <pv-button type="submit" class="w-full mt-2" :label="loading ? t('auth.sign-up.submitting') : t('auth.sign-up.submit')" :loading="loading" />
          <p class="switch-link">
            {{ t('auth.sign-up.has-account') }}
            <router-link :to="{ name: 'sign-in' }">{{ t('auth.sign-up.go-to-sign-in') }}</router-link>
          </p>
        </form>
      </template>
    </pv-card>

    <pv-dialog v-model:visible="termsVisible" modal :header="t('auth.sign-up.terms-title')" :style="{ width: '32rem' }" :breakpoints="{ '600px': '94vw' }">
      <p class="terms-body">{{ t('auth.sign-up.terms-body') }}</p>
      <template #footer>
        <pv-button :label="t('auth.sign-up.terms-close')" severity="secondary" outlined @click="termsVisible = false" />
        <pv-button :label="t('auth.sign-up.terms-accept')" icon="pi pi-check" @click="form.acceptedTerms = true; termsVisible = false" />
      </template>
    </pv-dialog>
  </auth-layout>
</template>

<style scoped>
.auth-card { width: 100%; max-width: 420px; }
.auth-title { font-size: 1.4rem; margin: 0; }
.required-legend { font-size: .8rem; margin-bottom: 1rem; }
.terms-field { margin-bottom: 1rem; }
.terms-row { display: flex; align-items: flex-start; gap: .6rem; }
.terms-label { font-size: .88rem; line-height: 1.4; cursor: pointer; font-weight: 400; margin: 0; }
.terms-link {
  background: none;
  border: 0;
  padding: 0;
  color: var(--color-accent-strong);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}
.terms-body { margin: 0; line-height: 1.6; font-size: .92rem; }
.switch-link { text-align: center; font-size: .9rem; margin: 1rem 0 0; }
.switch-link a { color: var(--color-accent-strong); font-weight: 700; }
</style>
