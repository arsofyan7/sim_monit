<script setup>
import { computed } from 'vue'
import { Server, Globe, Database, Webhook, Cpu } from 'lucide-vue-next'
import { useLocaleStore } from '../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps({
  targets: { type: Array, default: () => [] },
  selectedTargetId: { type: Number, default: null },
  portMatrix: { type: Array, default: () => [] },
})

const emit = defineEmits(['selectTarget'])

function getTypeIcon(type) {
  switch (type) {
    case 'server':
      return Server
    case 'website':
      return Globe
    case 'api':
      return Webhook
    case 'database':
      return Database
    default:
      return Cpu
  }
}

function getStatusDot(status) {
  if (status === 'ONLINE' || status === 'CONNECTED' || status === 'LISTENING') return 'bg-mint'
  if (status === 'OFFLINE' || status === 'CLOSED' || status === 'UNREACHABLE') return 'bg-coral'
  return 'bg-amberObs'
}

const activeTarget = computed(() =>
  props.targets.find((t) => t.id === props.selectedTargetId) || null
)
</script>

<template>
  <section v-if="targets.length > 0" class="obs-card p-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-obs-border">
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-display font-bold text-obs-text">{{ localeStore.t('pulse.title') }}</h3>
          <span class="px-2 py-0.5 text-[10px] font-mono rounded-full bg-obs-bg text-obs-text-secondary border border-obs-border tabular-nums">
            {{ targets.length }} {{ localeStore.t('pulse.nodes') }}
          </span>
        </div>
        <p class="text-xs text-obs-text-muted mt-0.5">
          {{ localeStore.t('pulse.subtitle') }}
        </p>
      </div>

      <!-- Legend -->
      <div class="flex items-center gap-3 text-[11px] font-mono text-obs-text-secondary">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-mint"></span> {{ localeStore.t('pulse.healthy') }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-amberObs"></span> {{ localeStore.t('pulse.pending') }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-coral"></span> {{ localeStore.t('pulse.down') }}
        </span>
      </div>
    </div>

    <!-- Node Grid -->
    <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      <button
        v-for="t in targets"
        :key="t.id"
        @click="emit('selectTarget', t.id)"
        class="text-left p-3.5 rounded-panel border transition-all duration-150 flex items-center justify-between gap-3"
        :class="
          t.id === selectedTargetId
            ? 'bg-obs-elevated border-electric shadow-obs'
            : 'bg-obs-bg/60 border-obs-border hover:border-obs-border-strong hover:bg-obs-elevated/60'
        "
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-9 h-9 rounded-control border flex items-center justify-center shrink-0"
            :class="
              t.id === selectedTargetId
                ? 'bg-electric-soft border-electric-border text-electric'
                : 'bg-obs-surface border-obs-border text-obs-text-secondary'
            "
          >
            <component :is="getTypeIcon(t.type)" :size="16" />
          </div>
          <div class="min-w-0">
            <div class="text-xs font-semibold text-obs-text truncate">{{ t.name }}</div>
            <div class="text-[11px] font-mono text-obs-text-muted truncate">
              {{ t.host }}<span v-if="t.port">:{{ t.port }}</span>
            </div>
          </div>
        </div>

        <div class="flex flex-col items-end gap-1 shrink-0">
          <span class="relative flex h-2.5 w-2.5">
            <span
              v-if="t.status === 'ONLINE' && t.id === selectedTargetId"
              class="obs-live-ring absolute inline-flex h-full w-full rounded-full bg-mint"
            ></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5" :class="getStatusDot(t.status)"></span>
          </span>
          <span class="text-[10px] font-mono uppercase text-obs-text-muted">{{ t.type }}</span>
        </div>
      </button>
    </div>

    <!-- Connected Sub-nodes (Actual Port Matrix Services for Active Target) -->
    <div v-if="activeTarget && portMatrix.length > 0" class="mt-4 pt-4 border-t border-obs-border">
      <div class="flex items-center gap-2 text-[11px] font-mono text-obs-text-muted mb-2.5">
        <span>{{ localeStore.t('pulse.detectedServicesOn') }}</span>
        <span class="text-obs-text font-semibold">{{ activeTarget.name }}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <div
          v-for="(svc, idx) in portMatrix"
          :key="idx"
          class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-control bg-obs-bg border border-obs-border text-xs font-mono"
        >
          <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getStatusDot(svc.status)"></span>
          <span class="text-obs-text">{{ svc.name }}</span>
          <span class="text-obs-text-muted">:{{ svc.port }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
