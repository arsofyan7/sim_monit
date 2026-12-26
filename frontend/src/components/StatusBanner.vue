<script setup>
import { computed } from 'vue'
import { CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-vue-next'
import { useLocaleStore } from '../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps({
  target: { type: Object, default: null },
  stats: { type: Object, default: null },
  incidents: { type: Array, default: () => [] },
})

const activeIncident = computed(() =>
  props.incidents.find((i) => !i.resolved_at) || null
)

const statusState = computed(() => {
  const s = props.stats?.status || props.target?.status || 'UNKNOWN'
  if (s === 'ONLINE') {
    // Check if latency or resource is high for warning/degraded visual
    const cpu = props.stats?.cpu_pct || 0
    const ram = props.stats?.ram_pct || 0
    const lat = props.stats?.current_latency_ms || 0
    if (cpu >= 95 || ram >= 95) {
      return {
        label: localeStore.t('statusBanner.criticalResource'),
        tone: 'coral',
        icon: AlertTriangle,
        summary: localeStore.t('statusBanner.criticalResourceSummary'),
      }
    }
    if (cpu >= 80 || ram >= 80 || lat >= 600) {
      return {
        label: localeStore.t('statusBanner.degraded'),
        tone: 'amber',
        icon: AlertTriangle,
        summary: localeStore.t('statusBanner.degradedSummary'),
      }
    }
    return {
      label: localeStore.t('statusBanner.operational'),
      tone: 'mint',
      icon: CheckCircle2,
      summary: localeStore.t('statusBanner.operationalSummary'),
    }
  }
  if (s === 'OFFLINE') {
    return {
      label: localeStore.t('statusBanner.offline'),
      tone: 'coral',
      icon: XCircle,
      summary: activeIncident.value?.cause || localeStore.t('statusBanner.offlineSummary'),
    }
  }
  if (s === 'PENDING') {
    return {
      label: localeStore.t('statusBanner.pending'),
      tone: 'amber',
      icon: Clock,
      summary: localeStore.t('statusBanner.pendingSummary'),
    }
  }
  return {
    label: localeStore.t('statusBanner.unknown'),
    tone: 'neutral',
    icon: Clock,
    summary: localeStore.t('statusBanner.unknownSummary'),
  }
})

const lastCheckFormatted = computed(() => {
  const ts = props.stats?.last_updated
  if (!ts) return localeStore.t('statusBanner.notRecorded')
  const d = new Date(ts)
  if (isNaN(d.getTime())) return localeStore.t('statusBanner.notRecorded')
  return d.toLocaleString(localeStore.dateLocale, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

const toneClasses = computed(() => {
  switch (statusState.value.tone) {
    case 'mint':
      return {
        bar: 'bg-mint',
        badge: 'bg-mint-soft text-mint border-mint-border',
        icon: 'text-mint',
      }
    case 'amber':
      return {
        bar: 'bg-amberObs',
        badge: 'bg-amberObs-soft text-amberObs border-amberObs-border',
        icon: 'text-amberObs',
      }
    case 'coral':
      return {
        bar: 'bg-coral',
        badge: 'bg-coral-soft text-coral border-coral-border',
        icon: 'text-coral',
      }
    default:
      return {
        bar: 'bg-obs-text-muted',
        badge: 'bg-obs-elevated text-obs-text-secondary border-obs-border',
        icon: 'text-obs-text-secondary',
      }
  }
})
</script>

<template>
  <section class="obs-card overflow-hidden relative">
    <!-- Left semantic accent bar -->
    <div class="absolute left-0 top-0 bottom-0 w-1" :class="toneClasses.bar"></div>

    <div class="p-4 sm:p-5 pl-5 sm:pl-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div class="flex items-start gap-3.5 min-w-0">
        <div
          class="w-10 h-10 rounded-panel border flex items-center justify-center shrink-0 mt-0.5"
          :class="toneClasses.badge"
        >
          <component :is="statusState.icon" :size="20" />
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2.5">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border"
              :class="toneClasses.badge"
            >
              <span class="w-1.5 h-1.5 rounded-full" :class="toneClasses.bar"></span>
              {{ statusState.label }}
            </span>
            <span v-if="stats?.uptime_duration" class="text-xs font-mono text-obs-text-secondary tabular-nums">
              {{ stats.uptime_duration }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-obs-text-secondary mt-1.5 leading-relaxed">
            {{ statusState.summary }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4 lg:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-obs-border shrink-0 text-xs font-mono">
        <div>
          <div class="text-[10px] uppercase tracking-wider text-obs-text-muted">Last Check</div>
          <div class="text-obs-text font-medium tabular-nums mt-0.5">{{ lastCheckFormatted }}</div>
        </div>
        <div>
          <div class="text-[10px] uppercase tracking-wider text-obs-text-muted">Polling</div>
          <div class="text-obs-text font-medium tabular-nums mt-0.5">{{ target?.polling_interval || 60 }}s</div>
        </div>
        <div v-if="stats?.total_checks > 0">
          <div class="text-[10px] uppercase tracking-wider text-obs-text-muted">Checks</div>
          <div class="text-obs-text font-medium tabular-nums mt-0.5">
            {{ stats.online_checks }}/{{ stats.total_checks }} UP
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
