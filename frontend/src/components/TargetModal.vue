<script setup>
import { ref, watch, reactive } from 'vue'
import { X, Activity } from 'lucide-vue-next'
import { useMonitorStore } from '../stores/monitor'
import { useLocaleStore } from '../stores/locale'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  targetToEdit: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const monitorStore = useMonitorStore()
const localeStore = useLocaleStore()

const isSubmitting = ref(false)
const isTesting = ref(false)
const testResult = ref(null)
const errorMessage = ref('')

const form = reactive({
  name: '',
  type: 'website',
  host: '',
  port: 443,
  polling_interval: 60,
  config: {
    username: 'root',
    password: '',
    private_key: '',
    url: '',
    method: 'GET',
    headers: {},
    expected_status_code: 200,
    db_engine: 'postgres',
    db_name: '',
  },
})

const headerList = ref([{ key: '', value: '' }])

watch(
  () => props.targetToEdit,
  (val) => {
    if (val) {
      form.name = val.name
      form.type = val.type
      form.host = val.host
      form.port = val.port
      form.polling_interval = val.polling_interval
      form.config = {
        username: val.config?.username || 'root',
        password: val.config?.password || '',
        private_key: val.config?.private_key || '',
        url: val.config?.url || val.host,
        method: val.config?.method || 'GET',
        headers: val.config?.headers || {},
        expected_status_code: val.config?.expected_status_code || 200,
        db_engine: val.config?.db_engine || 'postgres',
        db_name: val.config?.db_name || '',
      }
      if (val.config?.headers) {
        headerList.value = Object.entries(val.config.headers).map(([k, v]) => ({ key: k, value: v }))
      } else {
        headerList.value = [{ key: '', value: '' }]
      }
    } else {
      resetForm()
    }
    testResult.value = null
    errorMessage.value = ''
  },
  { immediate: true }
)

function resetForm() {
  form.name = ''
  form.type = 'website'
  form.host = 'https://'
  form.port = 443
  form.polling_interval = 60
  form.config = {
    username: 'root',
    password: '',
    private_key: '',
    url: '',
    method: 'GET',
    headers: {},
    expected_status_code: 200,
    db_engine: 'postgres',
    db_name: '',
  }
  headerList.value = [{ key: '', value: '' }]
}

function handleTypeChange(newType) {
  form.type = newType
  testResult.value = null
  if (newType === 'website') {
    form.host = form.host && form.host.startsWith('http') ? form.host : 'https://google.com'
    form.port = 443
    form.config.expected_status_code = 200
  } else if (newType === 'api') {
    form.host = form.host && form.host.startsWith('http') ? form.host : 'https://api.github.com'
    form.port = 443
    form.config.method = 'GET'
    form.config.expected_status_code = 200
  } else if (newType === 'server') {
    form.host = '192.168.1.100'
    form.port = 22
    form.config.username = 'root'
  } else if (newType === 'database') {
    form.host = '127.0.0.1'
    form.port = 5432
    form.config.db_engine = 'postgres'
  }
}

function addHeader() {
  headerList.value.push({ key: '', value: '' })
}

function removeHeader(index) {
  headerList.value.splice(index, 1)
}

function buildHeadersObject() {
  const headers = {}
  for (const h of headerList.value) {
    if (h.key.trim()) {
      headers[h.key.trim()] = h.value.trim()
    }
  }
  return headers
}

async function handleTestConnection() {
  testResult.value = null
  errorMessage.value = ''
  isTesting.value = true

  form.config.headers = buildHeadersObject()

  try {
    const payload = {
      type: form.type,
      host: form.host,
      port: Number(form.port) || 0,
      config: { ...form.config },
    }
    const res = await monitorStore.testConnection(payload)
    testResult.value = res
  } catch (err) {
    testResult.value = {
      success: false,
      message: err.message,
      latency_ms: 0,
    }
  } finally {
    isTesting.value = false
  }
}

async function handleSubmit() {
  errorMessage.value = ''
  isSubmitting.value = true

  form.config.headers = buildHeadersObject()
  if (form.type === 'website' || form.type === 'api') {
    form.config.url = form.host
  }

  const payload = {
    name: form.name,
    type: form.type,
    host: form.host,
    port: Number(form.port) || 0,
    polling_interval: Number(form.polling_interval) || 60,
    config: form.config,
  }

  try {
    if (props.targetToEdit) {
      await monitorStore.updateTarget(props.targetToEdit.id, payload)
    } else {
      await monitorStore.createTarget(payload)
    }
    emit('saved')
    emit('close')
  } catch (err) {
    errorMessage.value = err.message
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    @click.self="emit('close')"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
  >
    <div class="obs-card bg-obs-surface border-obs-border-strong w-full max-w-2xl p-6 shadow-obs-lg overflow-y-auto max-h-[90vh]">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-obs-border pb-4 mb-5">
        <div>
          <h2 class="text-base font-display font-bold text-obs-text flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-mint"></span>
            {{ targetToEdit ? localeStore.t('targetModal.editTitle') : localeStore.t('targetModal.createTitle') }}
          </h2>
          <p class="text-xs font-mono text-obs-text-muted mt-0.5">
            {{ localeStore.t('targetModal.subtitle') }}
          </p>
        </div>
        <button
          @click="emit('close')"
          class="p-1.5 rounded-lg text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated"
          :aria-label="localeStore.t('targetModal.closeAria')"
        >
          <X :size="18" />
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div v-if="errorMessage" class="p-3 rounded-control bg-coral-soft border border-coral-border text-coral text-xs font-mono">
          {{ errorMessage }}
        </div>

        <div>
          <label class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.targetName') }}</label>
          <input
            v-model="form.name"
            required
            type="text"
            :placeholder="localeStore.t('targetModal.targetNamePlaceholder')"
            class="w-full px-3.5 py-2 obs-input text-sm"
          />
        </div>

        <div>
          <label class="block text-xs font-mono uppercase text-obs-text-secondary mb-1.5">{{ localeStore.t('targetModal.targetType') }}</label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              v-for="t in [
                { id: 'website', label: localeStore.t('targetModal.typeWebsite'), sub: 'HTTP/HTTPS' },
                { id: 'api', label: localeStore.t('targetModal.typeApi'), sub: 'REST / Headers' },
                { id: 'server', label: localeStore.t('targetModal.typeServer'), sub: 'SSH Agentless' },
                { id: 'database', label: localeStore.t('targetModal.typeDatabase'), sub: 'TCP Probe' },
              ]"
              :key="t.id"
              @click="handleTypeChange(t.id)"
              class="p-2.5 rounded-control border text-left transition-colors"
              :class="
                form.type === t.id
                  ? 'bg-electric-soft border-electric-border text-electric'
                  : 'bg-obs-bg border-obs-border text-obs-text-secondary hover:border-obs-border-strong'
              "
            >
              <div class="text-xs font-semibold">{{ t.label }}</div>
              <div class="text-[10px] font-mono text-obs-text-muted">{{ t.sub }}</div>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">
              {{ form.type === 'website' || form.type === 'api' ? localeStore.t('targetModal.urlLabel') : localeStore.t('targetModal.hostLabel') }}
            </label>
            <input
              v-model="form.host"
              required
              type="text"
              :placeholder="form.type === 'website' ? 'https://example.com' : '192.168.1.50'"
              class="w-full px-3.5 py-2 obs-input text-sm font-mono"
            />
          </div>
          <div>
            <label class="block text-xs font-mono uppercase text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.portLabel') }}</label>
            <input
              v-model="form.port"
              type="number"
              class="w-full px-3.5 py-2 obs-input text-sm font-mono tabular-nums"
            />
          </div>
        </div>

        <!-- SSH Config -->
        <div v-if="form.type === 'server'" class="p-4 rounded-panel bg-obs-bg border border-obs-border space-y-3">
          <div class="text-xs font-mono text-electric font-semibold uppercase">{{ localeStore.t('targetModal.sshSectionTitle') }}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.sshUsername') }}</label>
              <input v-model="form.config.username" type="text" placeholder="root" class="w-full px-3 py-1.5 obs-input text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.sshPassword') }}</label>
              <input v-model="form.config.password" type="password" placeholder="••••••••" class="w-full px-3 py-1.5 obs-input text-sm font-mono" />
            </div>
          </div>
          <div>
            <label class="block text-xs text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.sshPrivateKey') }}</label>
            <textarea
              v-model="form.config.private_key"
              rows="2"
              placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..."
              class="w-full px-3 py-1.5 obs-input text-xs font-mono"
            ></textarea>
          </div>
        </div>

        <!-- Website / API Config -->
        <div v-if="form.type === 'website' || form.type === 'api'" class="p-4 rounded-panel bg-obs-bg border border-obs-border space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.expectedStatusCode') }}</label>
              <input v-model="form.config.expected_status_code" type="number" placeholder="200" class="w-full px-3 py-1.5 obs-input text-sm font-mono" />
            </div>
            <div v-if="form.type === 'api'">
              <label class="block text-xs text-obs-text-secondary mb-1">{{ localeStore.t('targetModal.httpMethod') }}</label>
              <select v-model="form.config.method" class="w-full px-3 py-1.5 obs-input text-sm font-mono">
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="HEAD">HEAD</option>
              </select>
            </div>
          </div>

          <div v-if="form.type === 'api'">
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs text-obs-text-secondary">{{ localeStore.t('targetModal.requestHeaders') }}</label>
              <button @click="addHeader" type="button" class="text-[11px] text-electric hover:underline font-mono">
                {{ localeStore.t('targetModal.addHeader') }}
              </button>
            </div>
            <div v-for="(h, idx) in headerList" :key="idx" class="flex gap-2 mb-2">
              <input v-model="h.key" type="text" :placeholder="localeStore.t('targetModal.headerKeyPlaceholder')" class="w-1/2 px-2.5 py-1 text-xs obs-input font-mono" />
              <input v-model="h.value" type="text" :placeholder="localeStore.t('targetModal.headerValuePlaceholder')" class="w-1/2 px-2.5 py-1 text-xs obs-input font-mono" />
              <button @click="removeHeader(idx)" type="button" class="px-2 text-obs-text-muted hover:text-coral">&times;</button>
            </div>
          </div>
        </div>

        <!-- Polling Interval -->
        <div>
          <label class="block text-xs font-mono uppercase text-obs-text-secondary mb-1.5">{{ localeStore.t('targetModal.pollingInterval') }}</label>
          <div class="grid grid-cols-4 gap-2">
            <button
              type="button"
              v-for="sec in [10, 30, 60, 300]"
              :key="sec"
              @click="form.polling_interval = sec"
              class="py-2 rounded-control border text-center font-mono text-xs font-medium transition-colors"
              :class="
                form.polling_interval === sec
                  ? 'bg-electric-soft border-electric-border text-electric'
                  : 'bg-obs-bg border-obs-border text-obs-text-secondary hover:border-obs-border-strong'
              "
            >
              {{ sec < 60 ? `${sec} ${localeStore.t('common.secondUnit')}` : `${sec / 60} ${localeStore.t('common.minuteUnit')}` }}
            </button>
          </div>
        </div>

        <!-- Test Result -->
        <div
          v-if="testResult"
          class="p-3 rounded-control border text-xs font-mono"
          :class="
            testResult.success
              ? 'bg-mint-soft border-mint-border text-mint'
              : 'bg-coral-soft border-coral-border text-coral'
          "
        >
          <div class="font-semibold flex items-center justify-between">
            <span>{{ testResult.success ? localeStore.t('targetModal.testSuccess') : localeStore.t('targetModal.testFailed') }}</span>
            <span v-if="testResult.latency_ms > 0">{{ testResult.latency_ms.toFixed(1) }} ms</span>
          </div>
          <div class="text-[11px] mt-0.5 text-obs-text">{{ testResult.message }}</div>
        </div>

        <!-- Footer Actions -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-obs-border">
          <button
            @click="handleTestConnection"
            type="button"
            :disabled="isTesting || !form.host"
            class="flex items-center justify-center gap-2 px-3.5 py-2 obs-btn-secondary text-xs font-mono disabled:opacity-50"
          >
            <Activity :size="14" class="text-electric" :class="{ 'animate-spin': isTesting }" />
            {{ isTesting ? localeStore.t('targetModal.testing') : localeStore.t('targetModal.testConnection') }}
          </button>

          <div class="flex items-center justify-end gap-2">
            <button @click="emit('close')" type="button" class="px-4 py-2 obs-btn-secondary text-xs">
              {{ localeStore.t('common.cancel') }}
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-5 py-2 obs-btn-primary text-xs disabled:opacity-50"
            >
              {{ isSubmitting ? localeStore.t('common.saving') : localeStore.t('targetModal.saveTarget') }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>
