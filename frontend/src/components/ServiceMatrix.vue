<script setup>
import { ref, computed } from 'vue'
import { Network, Search, X } from 'lucide-vue-next'
import { useLocaleStore } from '../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps({
  portMatrix: { type: Array, default: () => [] },
})

const searchQuery = ref('')
const statusFilter = ref('all') // 'all', 'healthy', 'down'
const selectedService = ref(null)

function isHealthyStatus(status) {
  return ['CONNECTED', 'LISTENING', 'RESOLVED'].includes(status)
}

function isDownStatus(status) {
  return ['CLOSED', 'UNREACHABLE', 'TIMEOUT', 'ERROR'].includes(status)
}

function getStatusBadge(status) {
  if (isHealthyStatus(status)) {
    return {
      cls: 'bg-mint-soft border-mint-border text-mint',
      dot: 'bg-mint',
      text: status,
    }
  }
  if (isDownStatus(status)) {
    return {
      cls: 'bg-coral-soft border-coral-border text-coral',
      dot: 'bg-coral',
      text: status,
    }
  }
  return {
    cls: 'bg-amberObs-soft border-amberObs-border text-amberObs',
    dot: 'bg-amberObs',
    text: status || 'UNKNOWN',
  }
}

function formatLatency(item) {
  const val = item?.latency_ms ?? item?.latency
  if (val != null && !isNaN(val) && val > 0) {
    return `${Number(val).toFixed(1)} ms`
  }
  return '--'
}

const filteredServices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return props.portMatrix.filter((item) => {
    const matchesSearch =
      !q ||
      (item.name || '').toLowerCase().includes(q) ||
      String(item.port || '').includes(q)

    const matchesStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'healthy' && isHealthyStatus(item.status)) ||
      (statusFilter.value === 'down' && isDownStatus(item.status))

    return matchesSearch && matchesStatus
  })
})
</script>

<template>
  <section class="obs-card p-5 flex flex-col h-full">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-obs-border">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-control bg-electric-soft border border-electric-border text-electric flex items-center justify-center shrink-0">
          <Network :size="17" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-display font-bold text-obs-text">{{ localeStore.t('serviceMatrix.title') }}</h3>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-obs-bg text-obs-text-secondary border border-obs-border tabular-nums">
              {{ portMatrix.length }}
            </span>
          </div>
          <p class="text-xs text-obs-text-muted mt-0.5">
            {{ localeStore.t('serviceMatrix.subtitle') }}
          </p>
        </div>
      </div>

      <!-- Filter Pills -->
      <div v-if="portMatrix.length > 0" class="inline-flex rounded-control bg-obs-bg border border-obs-border p-0.5 text-[11px] font-mono self-start sm:self-auto">
        <button
          v-for="f in [
            { id: 'all', label: localeStore.t('serviceMatrix.filterAll') },
            { id: 'healthy', label: localeStore.t('serviceMatrix.filterHealthy') },
            { id: 'down', label: localeStore.t('serviceMatrix.filterDown') },
          ]"
          :key="f.id"
          @click="statusFilter = f.id"
          class="px-2.5 py-1 rounded-lg transition-colors"
          :class="
            statusFilter === f.id
              ? 'bg-obs-elevated text-obs-text font-semibold'
              : 'text-obs-text-muted hover:text-obs-text'
          "
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <!-- Search -->
    <div v-if="portMatrix.length > 0" class="mt-3 relative">
      <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-obs-text-muted" />
      <input
        v-model="searchQuery"
        type="text"
        :placeholder="localeStore.t('serviceMatrix.searchPlaceholder')"
        class="w-full pl-8 pr-3 py-1.5 text-xs obs-input font-mono"
      />
    </div>

    <!-- Content -->
    <div class="mt-3 flex-1 flex flex-col">
      <div
        v-if="portMatrix.length === 0"
        class="flex-1 py-10 flex flex-col items-center justify-center text-center text-obs-text-muted text-xs font-mono"
      >
        {{ localeStore.t('serviceMatrix.empty') }}
      </div>

      <div
        v-else-if="filteredServices.length === 0"
        class="flex-1 py-10 flex flex-col items-center justify-center text-center text-obs-text-muted text-xs font-mono"
      >
        {{ localeStore.t('serviceMatrix.noMatch') }}
      </div>

      <div v-else class="overflow-x-auto max-h-[320px] overflow-y-auto">
        <table class="w-full text-left text-xs">
          <thead class="sticky top-0 bg-obs-surface border-b border-obs-border text-[11px] font-mono uppercase text-obs-text-muted">
            <tr>
              <th class="py-2.5 pr-3 font-medium">{{ localeStore.t('serviceMatrix.colService') }}</th>
              <th class="py-2.5 px-2 font-medium">{{ localeStore.t('serviceMatrix.colPort') }}</th>
              <th class="py-2.5 px-2 font-medium">{{ localeStore.t('serviceMatrix.colStatus') }}</th>
              <th class="py-2.5 pl-2 text-right font-medium">{{ localeStore.t('serviceMatrix.colLatency') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-obs-border/70">
            <tr
              v-for="(item, idx) in filteredServices"
              :key="idx"
              @click="selectedService = item"
              class="hover:bg-obs-elevated/60 cursor-pointer transition-colors"
            >
              <td class="py-2.5 pr-3 font-medium text-obs-text truncate max-w-[160px]" :title="item.name">
                {{ item.name }}
              </td>
              <td class="py-2.5 px-2 font-mono text-obs-text-secondary tabular-nums">
                {{ item.port }}
              </td>
              <td class="py-2.5 px-2">
                <span
                  class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold whitespace-nowrap"
                  :class="getStatusBadge(item.status).cls"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getStatusBadge(item.status).dot"></span>
                  {{ getStatusBadge(item.status).text }}
                </span>
              </td>
              <td class="py-2.5 pl-2 text-right font-mono text-obs-text-secondary tabular-nums whitespace-nowrap">
                {{ formatLatency(item) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Service Detail Modal -->
    <div
      v-if="selectedService"
      @click.self="selectedService = null"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div class="obs-card bg-obs-elevated border-obs-border-strong w-full max-w-md p-5 shadow-obs-lg">
        <div class="flex items-center justify-between pb-3 border-b border-obs-border">
          <div>
            <h4 class="text-sm font-display font-bold text-obs-text">{{ selectedService.name }}</h4>
            <p class="text-xs font-mono text-obs-text-muted">{{ localeStore.t('serviceMatrix.detailTitle') }}</p>
          </div>
          <button
            @click="selectedService = null"
            class="p-1.5 rounded-lg text-obs-text-secondary hover:text-obs-text hover:bg-obs-surface"
            :aria-label="localeStore.t('serviceMatrix.closeDetail')"
          >
            <X :size="16" />
          </button>
        </div>

        <dl class="mt-4 space-y-3 text-xs font-mono">
          <div class="flex justify-between">
            <dt class="text-obs-text-muted">{{ localeStore.t('serviceMatrix.colPort') }}</dt>
            <dd class="text-obs-text font-semibold tabular-nums">{{ selectedService.port }}</dd>
          </div>
          <div class="flex justify-between items-center">
            <dt class="text-obs-text-muted">{{ localeStore.t('serviceMatrix.probeStatus') }}</dt>
            <dd>
              <span
                class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold"
                :class="getStatusBadge(selectedService.status).cls"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="getStatusBadge(selectedService.status).dot"></span>
                {{ getStatusBadge(selectedService.status).text }}
              </span>
            </dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-obs-text-muted">{{ localeStore.t('serviceMatrix.responseLatency') }}</dt>
            <dd class="text-obs-text font-semibold tabular-nums">{{ formatLatency(selectedService) }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>
