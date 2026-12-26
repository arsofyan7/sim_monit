<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Activity } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useLocaleStore } from '../stores/locale'

const authStore = useAuthStore()
const localeStore = useLocaleStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

async function handleRegister() {
  errorMessage.value = ''
  isLoading.value = true
  try {
    await authStore.register(name.value, email.value, password.value)
    router.push('/dashboard')
  } catch (err) {
    errorMessage.value = err.message
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-obs-bg relative">
    <!-- Top-right Language Switcher -->
    <div class="absolute top-4 right-4 inline-flex rounded-control bg-obs-surface border border-obs-border p-0.5 text-[11px] font-mono">
      <button
        @click="localeStore.setLocale('id')"
        class="px-2.5 py-1 rounded-lg transition-colors font-semibold"
        :class="localeStore.isId ? 'bg-electric-soft text-electric' : 'text-obs-text-muted hover:text-obs-text'"
      >
        ID
      </button>
      <button
        @click="localeStore.setLocale('en')"
        class="px-2.5 py-1 rounded-lg transition-colors font-semibold"
        :class="localeStore.isEn ? 'bg-electric-soft text-electric' : 'text-obs-text-muted hover:text-obs-text'"
      >
        EN
      </button>
    </div>

    <div class="w-full max-w-md">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-panel bg-obs-surface border border-obs-border-strong text-mint mb-4 shadow-obs">
          <Activity :size="24" />
        </div>
        <h1 class="text-2xl font-display font-bold tracking-tight text-obs-text">
          SIM_MONIT
        </h1>
        <p class="text-xs font-mono text-obs-text-muted mt-1">
          {{ localeStore.t('auth.tagline') }}
        </p>
      </div>

      <div class="obs-card p-7 sm:p-8 shadow-obs-lg">
        <h2 class="text-base font-display font-bold text-obs-text mb-1">{{ localeStore.t('auth.registerTitle') }}</h2>
        <p class="text-xs text-obs-text-secondary mb-6">{{ localeStore.t('auth.registerSubtitle') }}</p>

        <div v-if="errorMessage" class="mb-4 p-3 rounded-control bg-coral-soft border border-coral-border text-coral text-xs font-mono">
          {{ errorMessage }}
        </div>

        <form @submit.prevent="handleRegister" class="space-y-4">
          <div>
            <label for="reg-name" class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">{{ localeStore.t('auth.nameLabel') }}</label>
            <input
              id="reg-name"
              v-model="name"
              type="text"
              required
              class="w-full px-3.5 py-2.5 obs-input text-sm"
              :placeholder="localeStore.t('auth.namePlaceholder')"
            />
          </div>

          <div>
            <label for="reg-email" class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">{{ localeStore.t('auth.emailLabel') }}</label>
            <input
              id="reg-email"
              v-model="email"
              type="email"
              required
              class="w-full px-3.5 py-2.5 obs-input text-sm"
              placeholder="user@siberhub.id"
            />
          </div>

          <div>
            <label for="reg-password" class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">{{ localeStore.t('auth.passwordLabel') }}</label>
            <input
              id="reg-password"
              v-model="password"
              type="password"
              required
              minlength="6"
              class="w-full px-3.5 py-2.5 obs-input text-sm"
              :placeholder="localeStore.t('auth.passwordMinPlaceholder')"
            />
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-2.5 px-4 obs-btn-primary text-sm disabled:opacity-50 mt-2"
          >
            {{ isLoading ? localeStore.t('auth.registering') : localeStore.t('auth.registerBtn') }}
          </button>
        </form>

        <div class="mt-6 pt-5 border-t border-obs-border text-center text-xs text-obs-text-secondary">
          {{ localeStore.t('auth.hasAccount') }}
          <router-link to="/login" class="text-electric hover:underline font-semibold ml-1">
            {{ localeStore.t('auth.loginLink') }}
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
