<script setup>
import { ref, watch } from 'vue'
import { Send, X, Check, ExternalLink } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useMonitorStore } from '../stores/monitor'
import { useLocaleStore } from '../stores/locale'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const authStore = useAuthStore()
const monitorStore = useMonitorStore()
const localeStore = useLocaleStore()

const isLoading = ref(false)
const isSaving = ref(false)
const isTesting = ref(false)
const showToken = ref(false)
const saveSuccess = ref(false)
const testResult = ref(null)
const activeTestTargetId = ref('global')

const form = ref({
  telegram_enabled: false,
  telegram_bot_token: '',
  telegram_mode: 'all',
  telegram_chat_id: '',
  target_mappings: {},
})

function ensureTargetMappings() {
  const mappings = { ...(form.value.target_mappings || {}) }
  for (const t of monitorStore.targets) {
    if (!mappings[t.id]) {
      mappings[t.id] = {
        enabled: true,
        chat_id: form.value.telegram_chat_id || '',
      }
    }
  }
  form.value.target_mappings = mappings
}

async function fetchSettings() {
  if (!authStore.token) return
  isLoading.value = true
  testResult.value = null
  saveSuccess.value = false

  try {
    const res = await fetch('/api/notifications/telegram', {
      headers: { Authorization: `Bearer ${authStore.token}` },
    })
    if (res.ok) {
      const data = await res.json()
      form.value = {
        telegram_enabled: data.telegram_enabled ?? false,
        telegram_bot_token: data.telegram_bot_token || '',
        telegram_mode: data.telegram_mode || 'all',
        telegram_chat_id: data.telegram_chat_id || '',
        target_mappings: data.target_mappings || {},
      }
      ensureTargetMappings()
    }
  } catch (err) {
    console.error('Failed to fetch telegram settings:', err)
  } finally {
    isLoading.value = false
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) fetchSettings()
  }
)

async function handleSave() {
  if (!authStore.token) return
  isSaving.value = true
  saveSuccess.value = false
  testResult.value = null

  try {
    const res = await fetch('/api/notifications/telegram', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify(form.value),
    })

    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menyimpan pengaturan')
    }

    saveSuccess.value = true
    setTimeout(() => {
      saveSuccess.value = false
    }, 3000)
  } catch (err) {
    alert(err.message)
  } finally {
    isSaving.value = false
  }
}

async function handleTestNotification() {
  if (!form.value.telegram_bot_token) {
    testResult.value = {
      success: false,
      message: localeStore.t('telegramModal.errMissingToken'),
    }
    return
  }

  let chatIDToTest = form.value.telegram_chat_id
  if (form.value.telegram_mode === 'per_target') {
    if (activeTestTargetId.value !== 'global' && form.value.target_mappings[activeTestTargetId.value]) {
      chatIDToTest = form.value.target_mappings[activeTestTargetId.value].chat_id
    } else {
      const firstTarget = monitorStore.targets.find((t) => form.value.target_mappings[t.id]?.chat_id)
      if (firstTarget) {
        chatIDToTest = form.value.target_mappings[firstTarget.id].chat_id
      }
    }
  }

  if (!chatIDToTest) {
    testResult.value = {
      success: false,
      message: localeStore.t('telegramModal.errMissingChatId'),
    }
    return
  }

  isTesting.value = true
  testResult.value = null

  try {
    const res = await fetch('/api/notifications/telegram/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        bot_token: form.value.telegram_bot_token,
        chat_id: chatIDToTest,
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      testResult.value = {
        success: false,
        message: data.error || localeStore.t('telegramModal.errTestFailed'),
      }
    } else {
      testResult.value = {
        success: true,
        message: localeStore.t('telegramModal.testSuccessMsg', { chatId: chatIDToTest }),
      }
    }
  } catch (err) {
    testResult.value = {
      success: false,
      message: localeStore.t('telegramModal.errContactServer') + err.message,
    }
  } finally {
    isTesting.value = false
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    @click.self="emit('close')"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
  >
    <div class="obs-card bg-obs-surface border-obs-border-strong w-full max-w-2xl p-6 shadow-obs-lg overflow-hidden max-h-[90vh] flex flex-col">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-obs-border pb-4 mb-4">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-control bg-electric-soft border border-electric-border text-electric flex items-center justify-center shrink-0">
            <Send :size="17" />
          </div>
          <div>
            <h2 class="text-base font-display font-bold text-obs-text">{{ localeStore.t('telegramModal.title') }}</h2>
            <p class="text-xs font-mono text-obs-text-muted mt-0.5">
              {{ localeStore.t('telegramModal.subtitle') }}
            </p>
          </div>
        </div>
        <button
          @click="emit('close')"
          class="p-1.5 rounded-lg text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated"
          :aria-label="localeStore.t('targetModal.closeAria')"
        >
          <X :size="18" />
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="py-12 flex flex-col items-center justify-center text-obs-text-muted gap-2">
        <div class="w-6 h-6 rounded-full border-2 border-obs-border border-t-electric animate-spin"></div>
        <span class="text-xs font-mono">{{ localeStore.t('telegramModal.loading') }}</span>
      </div>

      <!-- Body -->
      <div v-else class="flex-1 overflow-y-auto space-y-5 pr-1 text-sm">
        <!-- Master Toggle -->
        <div class="p-4 rounded-panel bg-obs-bg border border-obs-border flex items-center justify-between gap-4">
          <div class="space-y-0.5">
            <div class="text-sm font-semibold text-obs-text flex items-center gap-2">
              {{ localeStore.t('telegramModal.enableTitle') }}
              <span
                class="px-2 py-0.5 text-[10px] font-mono rounded-full uppercase border"
                :class="
                  form.telegram_enabled
                    ? 'bg-mint-soft text-mint border-mint-border'
                    : 'bg-obs-surface text-obs-text-muted border-obs-border'
                "
              >
                {{ form.telegram_enabled ? localeStore.t('telegramModal.statusActive') : localeStore.t('telegramModal.statusInactive') }}
              </span>
            </div>
            <p class="text-xs font-mono text-obs-text-muted">
              {{ localeStore.t('telegramModal.enableDesc') }}
            </p>
          </div>

          <label class="relative inline-flex items-center cursor-pointer shrink-0">
            <input type="checkbox" v-model="form.telegram_enabled" class="sr-only peer" />
            <div class="w-11 h-6 bg-obs-elevated border border-obs-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-obs-text after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-mint peer-checked:border-mint"></div>
          </label>
        </div>

        <!-- Bot Token -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="block text-xs font-mono uppercase text-obs-text-secondary font-semibold">
              {{ localeStore.t('telegramModal.botTokenLabel') }}
            </label>
            <a
              href="https://t.me/BotFather"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] text-electric hover:underline font-mono inline-flex items-center gap-1"
            >
              {{ localeStore.t('telegramModal.createBotLink') }} <ExternalLink :size="11" />
            </a>
          </div>

          <div class="relative">
            <input
              :type="showToken ? 'text' : 'password'"
              v-model="form.telegram_bot_token"
              placeholder="123456789:ABCDefghIJKlmNoPQRstuVWXyz..."
              class="w-full px-3.5 py-2 pr-14 obs-input font-mono text-xs"
            />
            <button
              type="button"
              @click="showToken = !showToken"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-obs-text-muted hover:text-obs-text text-xs font-mono"
            >
              {{ showToken ? 'Hide' : 'Show' }}
            </button>
          </div>
          <p class="text-[11px] text-obs-text-muted font-mono">
            {{ localeStore.t('telegramModal.botTokenNote') }}
          </p>
        </div>

        <!-- Routing Mode -->
        <div class="space-y-2">
          <label class="block text-xs font-mono uppercase text-obs-text-secondary font-semibold">
            {{ localeStore.t('telegramModal.routingLabel') }}
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              class="flex items-start gap-3 p-3.5 rounded-panel border cursor-pointer transition-colors"
              :class="
                form.telegram_mode === 'all'
                  ? 'bg-electric-soft border-electric-border'
                  : 'bg-obs-bg border-obs-border hover:border-obs-border-strong'
              "
            >
              <input type="radio" value="all" v-model="form.telegram_mode" class="mt-0.5 text-electric" />
              <div class="text-xs">
                <div class="font-semibold text-obs-text mb-0.5">{{ localeStore.t('telegramModal.globalTitle') }}</div>
                <div class="text-obs-text-muted font-mono text-[11px] leading-relaxed">
                  {{ localeStore.t('telegramModal.globalDesc') }}
                </div>
              </div>
            </label>

            <label
              class="flex items-start gap-3 p-3.5 rounded-panel border cursor-pointer transition-colors"
              :class="
                form.telegram_mode === 'per_target'
                  ? 'bg-electric-soft border-electric-border'
                  : 'bg-obs-bg border-obs-border hover:border-obs-border-strong'
              "
            >
              <input type="radio" value="per_target" v-model="form.telegram_mode" class="mt-0.5 text-electric" />
              <div class="text-xs">
                <div class="font-semibold text-obs-text mb-0.5">{{ localeStore.t('telegramModal.perTargetTitle') }}</div>
                <div class="text-obs-text-muted font-mono text-[11px] leading-relaxed">
                  {{ localeStore.t('telegramModal.perTargetDesc') }}
                </div>
              </div>
            </label>
          </div>
        </div>

        <!-- Global Chat ID -->
        <div v-if="form.telegram_mode === 'all'" class="space-y-1.5 p-4 rounded-panel bg-obs-bg border border-obs-border">
          <label class="block text-xs font-mono uppercase text-obs-text-secondary font-semibold">
            {{ localeStore.t('telegramModal.globalChatIdLabel') }}
          </label>
          <input
            type="text"
            v-model="form.telegram_chat_id"
            :placeholder="localeStore.t('telegramModal.globalChatIdPlaceholder')"
            class="w-full px-3.5 py-2 obs-input font-mono text-xs"
          />
          <p class="text-[11px] text-obs-text-muted font-mono leading-relaxed">
            {{ localeStore.t('telegramModal.globalChatIdTip') }}
          </p>
        </div>

        <!-- Per-Target Routing -->
        <div v-else class="space-y-3 p-4 rounded-panel bg-obs-bg border border-obs-border">
          <div class="flex items-center justify-between">
            <label class="block text-xs font-mono uppercase text-obs-text-secondary font-semibold">
              {{ localeStore.t('telegramModal.perTargetListLabel') }}
            </label>
            <span class="text-[11px] font-mono text-obs-text-muted">{{ monitorStore.targets.length }} {{ localeStore.t('telegramModal.targetsCount') }}</span>
          </div>

          <div v-if="monitorStore.targets.length === 0" class="text-center py-6 text-obs-text-muted font-mono text-xs">
            {{ localeStore.t('telegramModal.noTargets') }}
          </div>

          <div v-else class="space-y-2 max-h-56 overflow-y-auto pr-1">
            <div
              v-for="target in monitorStore.targets"
              :key="target.id"
              class="p-3 rounded-control bg-obs-surface border border-obs-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3 min-w-[180px]">
                <input
                  type="checkbox"
                  v-model="form.target_mappings[target.id].enabled"
                  class="rounded bg-obs-bg border-obs-border text-electric w-4 h-4 cursor-pointer"
                />
                <div class="truncate">
                  <div class="font-medium text-obs-text text-xs truncate">{{ target.name }}</div>
                  <div class="text-[10px] font-mono text-obs-text-muted truncate">
                    {{ target.host }}<span v-if="target.port">:{{ target.port }}</span> · <span class="uppercase">{{ target.type }}</span>
                  </div>
                </div>
              </div>

              <div class="flex-1 max-w-sm">
                <input
                  type="text"
                  v-model="form.target_mappings[target.id].chat_id"
                  :disabled="!form.target_mappings[target.id].enabled"
                  :placeholder="localeStore.t('telegramModal.chatIdPlaceholder')"
                  class="w-full px-3 py-1.5 obs-input font-mono text-xs disabled:opacity-40"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="testResult"
          class="p-3 rounded-control border text-xs font-mono"
          :class="
            testResult.success
              ? 'bg-mint-soft border-mint-border text-mint'
              : 'bg-coral-soft border-coral-border text-coral'
          "
        >
          {{ testResult.message }}
        </div>

        <div v-if="saveSuccess" class="p-3 rounded-control border bg-mint-soft border-mint-border text-mint text-xs font-mono flex items-center gap-2">
          <Check :size="15" />
          {{ localeStore.t('telegramModal.saveSuccessMsg') }}
        </div>
      </div>

      <!-- Footer -->
      <div class="border-t border-obs-border pt-4 mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          @click="handleTestNotification"
          :disabled="isTesting || !form.telegram_bot_token"
          class="w-full sm:w-auto px-4 py-2 obs-btn-secondary text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send :size="13" class="text-electric" />
          {{ isTesting ? localeStore.t('telegramModal.testingBtn') : localeStore.t('telegramModal.testBtn') }}
        </button>

        <div class="w-full sm:w-auto flex items-center gap-2 justify-end">
          <button type="button" @click="emit('close')" class="px-4 py-2 obs-btn-secondary text-xs">
            {{ localeStore.t('common.close') }}
          </button>
          <button
            type="button"
            @click="handleSave"
            :disabled="isSaving"
            class="px-5 py-2 obs-btn-primary text-xs disabled:opacity-50"
          >
            {{ isSaving ? localeStore.t('common.saving') : localeStore.t('telegramModal.saveBtn') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
