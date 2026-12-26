<script setup>
import { computed } from 'vue'
import {
  LayoutDashboard,
  Server,
  Globe,
  Network,
  AlertTriangle,
  SlidersHorizontal,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Activity,
} from 'lucide-vue-next'
import { useMonitorStore } from '../stores/monitor'
import { useLocaleStore } from '../stores/locale'

const props = defineProps({
  activeSection: { type: String, default: 'overview' },
  collapsed: { type: Boolean, default: false },
  mobileOpen: { type: Boolean, default: false },
  telegramEnabled: { type: Boolean, default: false },
})

const emit = defineEmits([
  'selectSection',
  'toggleCollapse',
  'closeMobile',
  'openManageTargets',
  'openTelegramModal',
])

const monitorStore = useMonitorStore()
const localeStore = useLocaleStore()

const serverCount = computed(() =>
  monitorStore.targets.filter((t) => t.type === 'server').length
)
const webApiCount = computed(() =>
  monitorStore.targets.filter((t) => t.type === 'website' || t.type === 'api').length
)
const portCount = computed(() => {
  const pm = monitorStore.stats?.port_matrix || monitorStore.stats?.portMatrix || []
  return pm.length
})
const activeIncidentCount = computed(() =>
  monitorStore.incidents.filter((i) => !i.resolved_at).length
)

const onlineCount = computed(() =>
  monitorStore.targets.filter((t) => t.status === 'ONLINE').length
)

const navItems = computed(() => [
  {
    id: 'overview',
    label: localeStore.t('nav.overview'),
    icon: LayoutDashboard,
    badge: null,
  },
  {
    id: 'servers',
    label: localeStore.t('nav.servers'),
    icon: Server,
    badge: serverCount.value > 0 ? String(serverCount.value) : null,
  },
  {
    id: 'websites',
    label: localeStore.t('nav.websites'),
    icon: Globe,
    badge: webApiCount.value > 0 ? String(webApiCount.value) : null,
  },
  {
    id: 'services',
    label: localeStore.t('nav.services'),
    icon: Network,
    badge: portCount.value > 0 ? String(portCount.value) : null,
  },
  {
    id: 'incidents',
    label: localeStore.t('nav.incidents'),
    icon: AlertTriangle,
    badge: activeIncidentCount.value > 0 ? String(activeIncidentCount.value) : null,
    badgeTone: activeIncidentCount.value > 0 ? 'coral' : 'neutral',
  },
])

function handleNavClick(id) {
  emit('selectSection', id)
  emit('closeMobile')
}
</script>

<template>
  <!-- Mobile Backdrop -->
  <div
    v-if="mobileOpen"
    @click="emit('closeMobile')"
    class="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
  ></div>

  <aside
    class="fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col bg-obs-surface border-r border-obs-border transition-all duration-200 select-none shrink-0"
    :class="[
      collapsed ? 'lg:w-[72px]' : 'lg:w-[236px]',
      mobileOpen ? 'translate-x-0 w-[256px]' : '-translate-x-full lg:translate-x-0',
    ]"
  >
    <!-- Brand Header -->
    <div class="h-16 px-4 flex items-center justify-between border-b border-obs-border shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div class="relative w-9 h-9 rounded-control bg-obs-elevated border border-obs-border-strong flex items-center justify-center shrink-0 text-mint">
          <Activity class="w-4.5 h-4.5" :size="18" />
          <span
            v-if="monitorStore.targets.length > 0"
            class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-obs-surface"
            :class="onlineCount === monitorStore.targets.length ? 'bg-mint' : onlineCount > 0 ? 'bg-amberObs' : 'bg-coral'"
          ></span>
        </div>

        <div v-if="!collapsed || mobileOpen" class="min-w-0">
          <div class="font-display font-bold text-sm tracking-wide text-obs-text truncate">
            SIM_MONIT
          </div>
          <div class="text-[10px] text-obs-text-muted truncate leading-tight">
            Infrastructure &amp; Service Observability
          </div>
        </div>
      </div>

      <!-- Mobile Close -->
      <button
        @click="emit('closeMobile')"
        class="lg:hidden p-1.5 rounded-lg text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated"
        :aria-label="localeStore.t('nav.closeNav')"
      >
        <X :size="18" />
      </button>
    </div>

    <!-- Navigation Links -->
    <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Navigasi Utama">
      <div>
        <div
          v-if="!collapsed || mobileOpen"
          class="px-2.5 mb-2 text-[10px] font-mono uppercase tracking-widest text-obs-text-muted"
        >
          {{ localeStore.t('nav.observability') }}
        </div>
        <div class="space-y-1">
          <button
            v-for="item in navItems"
            :key="item.id"
            @click="handleNavClick(item.id)"
            :title="collapsed && !mobileOpen ? item.label : undefined"
            class="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-control text-[13px] font-medium transition-colors duration-150"
            :class="
              activeSection === item.id
                ? 'bg-electric-soft text-electric border border-electric-border'
                : 'text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated border border-transparent'
            "
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <component :is="item.icon" :size="17" class="shrink-0" />
              <span v-if="!collapsed || mobileOpen" class="truncate">{{ item.label }}</span>
            </div>

            <span
              v-if="(!collapsed || mobileOpen) && item.badge"
              class="px-1.5 py-0.5 text-[10px] font-mono rounded-full tabular-nums shrink-0"
              :class="
                item.badgeTone === 'coral'
                  ? 'bg-coral-soft text-coral border border-coral-border'
                  : 'bg-obs-bg text-obs-text-secondary border border-obs-border'
              "
            >
              {{ item.badge }}
            </span>
          </button>
        </div>
      </div>

      <!-- Management / Configuration -->
      <div>
        <div
          v-if="!collapsed || mobileOpen"
          class="px-2.5 mb-2 text-[10px] font-mono uppercase tracking-widest text-obs-text-muted"
        >
          {{ localeStore.t('nav.configuration') }}
        </div>
        <div class="space-y-1">
          <button
            @click="emit('openManageTargets'); emit('closeMobile')"
            :title="collapsed && !mobileOpen ? localeStore.t('nav.manageTargets') : undefined"
            class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-control text-[13px] font-medium text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated border border-transparent transition-colors duration-150"
          >
            <SlidersHorizontal :size="17" class="shrink-0" />
            <span v-if="!collapsed || mobileOpen" class="truncate">{{ localeStore.t('nav.manageTargets') }}</span>
          </button>

          <button
            @click="emit('openTelegramModal'); emit('closeMobile')"
            :title="collapsed && !mobileOpen ? localeStore.t('nav.notifications') : undefined"
            class="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-control text-[13px] font-medium text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated border border-transparent transition-colors duration-150"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <Send :size="17" class="shrink-0" />
              <span v-if="!collapsed || mobileOpen" class="truncate">{{ localeStore.t('nav.notifications') }}</span>
            </div>
            <span
              v-if="(!collapsed || mobileOpen) && telegramEnabled"
              class="w-2 h-2 rounded-full bg-mint shrink-0"
              :title="localeStore.t('nav.telegramActiveTitle')"
            ></span>
          </button>
        </div>
      </div>
    </nav>

    <!-- Footer: Collapse Toggle + Fleet Summary -->
    <div class="p-3 border-t border-obs-border space-y-2 shrink-0">
      <div
        v-if="(!collapsed || mobileOpen) && monitorStore.targets.length > 0"
        class="px-2.5 py-2 rounded-control bg-obs-bg border border-obs-border flex items-center justify-between text-[11px] font-mono"
      >
        <span class="text-obs-text-muted">{{ localeStore.t('nav.fleetOnline') }}</span>
        <span class="text-obs-text font-semibold tabular-nums">
          {{ onlineCount }}/{{ monitorStore.targets.length }}
        </span>
      </div>

      <button
        @click="emit('toggleCollapse')"
        class="hidden lg:flex w-full items-center justify-center gap-2 px-2.5 py-2 rounded-control text-xs text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated transition-colors"
        :aria-label="collapsed ? localeStore.t('nav.expandSidebar') : localeStore.t('nav.collapseSidebar')"
      >
        <PanelLeftOpen v-if="collapsed" :size="16" />
        <template v-else>
          <PanelLeftClose :size="16" />
          <span>{{ localeStore.t('nav.collapseSidebar') }}</span>
        </template>
      </button>
    </div>
  </aside>
</template>
