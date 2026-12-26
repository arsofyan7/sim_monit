<script setup>
import { computed } from 'vue'
import { ShieldCheck, Gauge, Cpu, HardDrive, Globe, Clock } from 'lucide-vue-next'
import { useLocaleStore } from '../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps({
  stats: { type: Object, default: null },
  target: { type: Object, default: null },
})

const isOnline = computed(() => props.stats?.status === 'ONLINE')
const isServer = computed(() => props.target?.type === 'server')

const latencyDisplay = computed(() => {
  if (!props.stats || props.stats.current_latency_ms == null) return '--'
  const lat = props.stats.current_latency_ms
  if (lat < 1 && lat > 0) return `${lat.toFixed(2)} ms`
  return `${Math.round(lat)} ms`
})

const latencyTone = computed(() => {
  const lat = props.stats?.current_latency_ms || 0
  if (lat <= 0) return 'text-obs-text-muted'
  if (lat < 200) return 'text-mint'
  if (lat < 600) return 'text-amberObs'
  return 'text-coral'
})

function getResourceTone(pct) {
  if (pct >= 95) return { text: 'text-coral', bar: 'bg-coral' }
  if (pct >= 80) return { text: 'text-amberObs', bar: 'bg-amberObs' }
  return { text: 'text-mint', bar: 'bg-mint' }
}

const sparklinePoints = computed(() => {
  if (!props.stats?.sparkline || props.stats.sparkline.length < 2) return ''
  const data = props.stats.sparkline
  const width = 112
  const height = 28
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = max - min || 1

  return data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width
      const y = height - ((val - min) / range) * (height - 6) - 3
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

const availabilityPct = computed(() => {
  if (props.stats?.uptime_rate_pct == null) return null
  return Number(props.stats.uptime_rate_pct)
})
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
    <!-- KPI 1: Availability / SLA -->
    <div class="obs-card p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-obs-text-secondary">{{ localeStore.t('statCard.availabilityTitle') }}</span>
        <div class="w-7 h-7 rounded-lg bg-electric-soft border border-electric-border text-electric flex items-center justify-center shrink-0">
          <ShieldCheck :size="15" />
        </div>
      </div>

      <div class="mt-3 flex items-baseline justify-between gap-2">
        <div class="text-2xl font-display font-bold font-mono tabular-nums text-obs-text">
          {{ availabilityPct != null ? availabilityPct.toFixed(2) + '%' : '--' }}
        </div>
        <span v-if="stats?.total_checks > 0" class="text-[11px] font-mono text-obs-text-muted tabular-nums">
          {{ stats.online_checks }}/{{ stats.total_checks }} UP
        </span>
      </div>

      <div class="mt-3 space-y-1.5">
        <div class="w-full bg-obs-bg rounded-full h-1.5 overflow-hidden border border-obs-border">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="
              (availabilityPct ?? 100) >= 99
                ? 'bg-mint'
                : (availabilityPct ?? 100) >= 95
                ? 'bg-amberObs'
                : 'bg-coral'
            "
            :style="{ width: `${Math.min(availabilityPct ?? 0, 100)}%` }"
          ></div>
        </div>
        <div class="flex items-center justify-between text-[11px] font-mono text-obs-text-muted">
          <span>{{ localeStore.t('statCard.activePeriod') }}</span>
          <span class="uppercase">{{ stats?.time_range || '1h' }}</span>
        </div>
      </div>
    </div>

    <!-- KPI 2: Response Time / Latency -->
    <div class="obs-card p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-obs-text-secondary">{{ localeStore.t('statCard.responseTimeTitle') }}</span>
        <div class="w-7 h-7 rounded-lg bg-mint-soft border border-mint-border text-mint flex items-center justify-center shrink-0">
          <Gauge :size="15" />
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between gap-3">
        <div class="text-2xl font-display font-bold font-mono tabular-nums" :class="latencyTone">
          {{ latencyDisplay }}
        </div>
        <div class="h-7 w-28 shrink-0 flex items-center" v-if="sparklinePoints">
          <svg class="w-full h-full overflow-visible" viewBox="0 0 112 28" aria-hidden="true">
            <polyline
              fill="none"
              stroke="#659EFF"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              :points="sparklinePoints"
            />
          </svg>
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between text-[11px] font-mono text-obs-text-muted">
        <span>{{ localeStore.t('statCard.trend1h') }}</span>
        <span v-if="stats?.current_latency_ms >= 600" class="text-amberObs">{{ localeStore.t('common.high') }}</span>
        <span v-else-if="stats?.current_latency_ms > 0" class="text-mint">{{ localeStore.t('common.normal') }}</span>
        <span v-else>--</span>
      </div>
    </div>

    <!-- KPI 3: Compute (Server) OR Endpoint Status (Website/API/DB) -->
    <div class="obs-card p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-obs-text-secondary">
          {{ isServer ? localeStore.t('statCard.computeLoad') : localeStore.t('statCard.protocolStatus') }}
        </span>
        <div class="w-7 h-7 rounded-lg bg-obs-elevated border border-obs-border text-obs-text-secondary flex items-center justify-center shrink-0">
          <Cpu v-if="isServer" :size="15" />
          <Globe v-else :size="15" />
        </div>
      </div>

      <div v-if="isServer" class="mt-3 space-y-2.5">
        <div>
          <div class="flex justify-between text-xs font-mono mb-1 tabular-nums">
            <span class="text-obs-text-secondary">CPU</span>
            <span class="font-semibold" :class="getResourceTone(stats?.cpu_pct || 0).text">
              {{ stats ? (stats.cpu_pct || 0).toFixed(1) + '%' : '--' }}
            </span>
          </div>
          <div class="w-full bg-obs-bg rounded-full h-1.5 overflow-hidden border border-obs-border">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="getResourceTone(stats?.cpu_pct || 0).bar"
              :style="{ width: `${Math.min(stats?.cpu_pct || 0, 100)}%` }"
            ></div>
          </div>
        </div>

        <div>
          <div class="flex justify-between text-xs font-mono mb-1 tabular-nums">
            <span class="text-obs-text-secondary">RAM</span>
            <span class="font-semibold" :class="getResourceTone(stats?.ram_pct || 0).text">
              {{ stats ? (stats.ram_pct || 0).toFixed(1) + '%' : '--' }}
            </span>
          </div>
          <div class="w-full bg-obs-bg rounded-full h-1.5 overflow-hidden border border-obs-border">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="getResourceTone(stats?.ram_pct || 0).bar"
              :style="{ width: `${Math.min(stats?.ram_pct || 0, 100)}%` }"
            ></div>
          </div>
        </div>
      </div>

      <div v-else class="mt-3 flex flex-col justify-between flex-1">
        <div>
          <span
            class="inline-flex items-center px-2.5 py-1 rounded-control font-mono font-semibold text-sm border tabular-nums"
            :class="
              isOnline
                ? 'bg-mint-soft text-mint border-mint-border'
                : 'bg-coral-soft text-coral border-coral-border'
            "
          >
            {{
              stats?.http_status
                ? `HTTP ${stats.http_status}`
                : isOnline
                ? 'LISTENING'
                : 'UNREACHABLE'
            }}
          </span>
        </div>
        <div class="mt-3 text-[11px] font-mono text-obs-text-muted truncate" :title="target?.host">
          {{ target?.host || 'Endpoint' }}
        </div>
      </div>
    </div>

    <!-- KPI 4: Storage (Server) OR Uptime Window (Website/API/DB) -->
    <div class="obs-card p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-obs-text-secondary">
          {{ isServer ? localeStore.t('statCard.diskStorage') : localeStore.t('statCard.targetCadence') }}
        </span>
        <div class="w-7 h-7 rounded-lg bg-obs-elevated border border-obs-border text-obs-text-secondary flex items-center justify-center shrink-0">
          <HardDrive v-if="isServer" :size="15" />
          <Clock v-else :size="15" />
        </div>
      </div>

      <div v-if="isServer" class="mt-3 flex flex-col justify-between flex-1">
        <div class="flex items-baseline justify-between gap-2">
          <div
            class="text-2xl font-display font-bold font-mono tabular-nums"
            :class="getResourceTone(stats?.disk_pct || 0).text"
          >
            {{ stats ? (stats.disk_pct || 0).toFixed(1) + '%' : '--' }}
          </div>
          <span class="text-[11px] font-mono text-obs-text-muted">{{ localeStore.t('statCard.rootLabel') }}</span>
        </div>

        <div class="mt-3 space-y-1.5">
          <div class="w-full bg-obs-bg rounded-full h-1.5 overflow-hidden border border-obs-border">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="getResourceTone(stats?.disk_pct || 0).bar"
              :style="{ width: `${Math.min(stats?.disk_pct || 0, 100)}%` }"
            ></div>
          </div>
          <div class="text-[11px] font-mono text-obs-text-muted">
            {{ localeStore.t('statCard.thresholdHint') }}
          </div>
        </div>
      </div>

      <div v-else class="mt-3 flex flex-col justify-between flex-1">
        <div class="text-2xl font-display font-bold font-mono tabular-nums text-obs-text">
          {{ target?.polling_interval || 60 }}s
        </div>
        <div class="mt-3 text-[11px] font-mono text-obs-text-muted truncate">
          {{ stats?.uptime_duration || localeStore.t('statCard.waitingUptime') }}
        </div>
      </div>
    </div>
  </div>
</template>
