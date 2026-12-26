<script setup>
import { ref, computed } from 'vue'
import { AlertTriangle, ShieldCheck, Clock } from 'lucide-vue-next'
import { useLocaleStore } from '../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps({
  incidents: { type: Array, default: () => [] },
  target: { type: Object, default: null },
})

const filterStatus = ref('all') // 'all', 'active', 'resolved'

const activeCount = computed(() => props.incidents.filter((i) => !i.resolved_at).length)
const resolvedCount = computed(() => props.incidents.filter((i) => !!i.resolved_at).length)

const filteredIncidents = computed(() => {
  if (filterStatus.value === 'active') return props.incidents.filter((i) => !i.resolved_at)
  if (filterStatus.value === 'resolved') return props.incidents.filter((i) => !!i.resolved_at)
  return props.incidents
})

function formatDuration(durationSec, startedAt, resolvedAt) {
  let sec = Number(durationSec) || 0
  if (!resolvedAt && startedAt) {
    const start = new Date(startedAt).getTime()
    sec = Math.max(1, Math.floor((Date.now() - start) / 1000))
  }

  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60

  if (h > 0) return `${h}${localeStore.t('common.hoursShort')} ${m}${localeStore.t('common.minutesShort')}`
  if (m > 0) return `${m}${localeStore.t('common.minutesShort')} ${s > 0 ? s + localeStore.t('common.secondsShort') : ''}`
  return `${s}${localeStore.t('common.secondsShort')}`
}

function formatDateTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString(localeStore.dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function formatTimeOnly(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleTimeString(localeStore.dateLocale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}
</script>

<template>
  <section class="obs-card p-5 flex flex-col h-full">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-obs-border">
      <div class="flex items-center gap-3">
        <div
          class="w-9 h-9 rounded-control border flex items-center justify-center shrink-0"
          :class="
            activeCount > 0
              ? 'bg-coral-soft border-coral-border text-coral'
              : 'bg-amberObs-soft border-amberObs-border text-amberObs'
          "
        >
          <AlertTriangle :size="17" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-display font-bold text-obs-text">{{ localeStore.t('incidents.title') }}</h3>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-obs-bg text-obs-text-secondary border border-obs-border tabular-nums">
              {{ incidents.length }}
            </span>
          </div>
          <p class="text-xs text-obs-text-muted mt-0.5">
            {{ activeCount }} {{ localeStore.t('incidents.activeCount') }} · {{ resolvedCount }} {{ localeStore.t('incidents.resolvedCount') }}
          </p>
        </div>
      </div>

      <!-- Filter Pills -->
      <div v-if="incidents.length > 0" class="inline-flex rounded-control bg-obs-bg border border-obs-border p-0.5 text-[11px] font-mono self-start sm:self-auto">
        <button
          v-for="f in [
            { id: 'all', label: localeStore.t('incidents.filterAll') },
            { id: 'active', label: localeStore.t('incidents.filterActive') },
            { id: 'resolved', label: localeStore.t('incidents.filterResolved') },
          ]"
          :key="f.id"
          @click="filterStatus = f.id"
          class="px-2.5 py-1 rounded-lg transition-colors"
          :class="
            filterStatus === f.id
              ? 'bg-obs-elevated text-obs-text font-semibold'
              : 'text-obs-text-muted hover:text-obs-text'
          "
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <!-- Body -->
    <div class="mt-4 flex-1 flex flex-col">
      <!-- Empty State -->
      <div
        v-if="incidents.length === 0"
        class="flex-1 py-10 flex flex-col items-center justify-center text-center gap-2"
      >
        <div class="w-11 h-11 rounded-panel bg-mint-soft border border-mint-border text-mint flex items-center justify-center">
          <ShieldCheck :size="20" />
        </div>
        <p class="text-sm font-semibold text-obs-text">{{ localeStore.t('incidents.emptyTitle') }}</p>
        <p class="text-xs font-mono text-obs-text-muted max-w-xs">
          {{ localeStore.t('incidents.emptyDesc') }}
        </p>
      </div>

      <div
        v-else-if="filteredIncidents.length === 0"
        class="flex-1 py-10 flex items-center justify-center text-xs font-mono text-obs-text-muted"
      >
        {{ localeStore.t('incidents.emptyFilter') }}
      </div>

      <!-- Timeline List -->
      <div v-else class="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
        <div
          v-for="inc in filteredIncidents"
          :key="inc.id"
          class="p-3.5 rounded-panel border text-xs transition-colors"
          :class="
            !inc.resolved_at
              ? 'bg-coral-soft border-coral-border'
              : 'bg-obs-bg/60 border-obs-border hover:border-obs-border-strong'
          "
        >
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div class="flex items-center gap-2">
              <span
                v-if="!inc.resolved_at"
                class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-coral text-white"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
                {{ localeStore.t('incidents.activeDown') }}
              </span>
              <span
                v-else
                class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-mint-soft text-mint border border-mint-border"
              >
                {{ localeStore.t('incidents.resolved') }}
              </span>

              <span class="font-mono font-semibold text-obs-text tabular-nums">
                {{ localeStore.t('incidents.duration') }} {{ formatDuration(inc.duration_seconds, inc.started_at, inc.resolved_at) }}
              </span>
            </div>

            <span
              v-if="inc.cause"
              class="text-[11px] font-mono text-obs-text-secondary truncate max-w-[220px]"
              :title="inc.cause"
            >
              {{ inc.cause }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 text-[11px] font-mono text-obs-text-muted">
            <Clock :size="12" class="shrink-0" />
            <span v-if="!inc.resolved_at">
              {{ localeStore.t('incidents.startedAt') }} <strong class="text-obs-text">{{ formatDateTime(inc.started_at) }}</strong> {{ localeStore.t('incidents.ongoing') }}
            </span>
            <span v-else>
              {{ formatDateTime(inc.started_at) }} — {{ formatTimeOnly(inc.resolved_at) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
