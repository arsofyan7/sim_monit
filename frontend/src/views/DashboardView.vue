<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Calendar, Plus, Server, Globe, ArrowRight } from 'lucide-vue-next'
import { useMonitorStore } from '../stores/monitor'
import { useAuthStore } from '../stores/auth'
import { useLocaleStore } from '../stores/locale'
import SidebarNavigation from '../components/SidebarNavigation.vue'
import Topbar from '../components/Topbar.vue'
import StatusBanner from '../components/StatusBanner.vue'
import StatCard from '../components/StatCard.vue'
import InfrastructurePulse from '../components/InfrastructurePulse.vue'
import ChartArea from '../components/ChartArea.vue'
import ServiceMatrix from '../components/ServiceMatrix.vue'
import IncidentCard from '../components/IncidentCard.vue'
import TargetModal from '../components/TargetModal.vue'
import ManageTargetsModal from '../components/ManageTargetsModal.vue'
import TelegramAlertModal from '../components/TelegramAlertModal.vue'

const monitorStore = useMonitorStore()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

// Navigation & Layout State
const activeSection = ref('overview') // 'overview', 'servers', 'websites', 'services', 'incidents'
const sidebarCollapsed = ref(false)
const mobileSidebarOpen = ref(false)
const telegramEnabled = ref(false)

// Modals
const isCreateModalOpen = ref(false)
const isManageModalOpen = ref(false)
const isTelegramModalOpen = ref(false)
const targetToEdit = ref(null)

// Custom Date Range Picker Modal
const isCustomDateModalOpen = ref(false)
const customFrom = ref('')
const customTo = ref('')

const sectionTitles = computed(() => ({
  overview: localeStore.t('nav.overview'),
  servers: localeStore.t('nav.servers'),
  websites: localeStore.t('nav.websites'),
  services: localeStore.t('nav.services'),
  incidents: localeStore.t('nav.incidents'),
}))

const currentSectionTitle = computed(() => sectionTitles.value[activeSection.value] || localeStore.t('nav.overview'))

const portMatrix = computed(() =>
  monitorStore.stats?.port_matrix || monitorStore.stats?.portMatrix || []
)

const serverTargets = computed(() =>
  monitorStore.targets.filter((t) => t.type === 'server')
)

const websiteApiTargets = computed(() =>
  monitorStore.targets.filter((t) => t.type === 'website' || t.type === 'api')
)

let pollTimer = null

function restartPollTimer() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }

  const intervalSec = Math.max(monitorStore.selectedTarget?.polling_interval || 60, 5)
  const intervalMs = intervalSec * 1000

  pollTimer = setInterval(() => {
    if (monitorStore.selectedTargetId) {
      monitorStore.fetchTargetStats(monitorStore.selectedTargetId)
      monitorStore.fetchMetrics(monitorStore.selectedTargetId, true)
      monitorStore.fetchTargetIncidents(monitorStore.selectedTargetId)
    }
  }, intervalMs)
}

async function checkTelegramStatus() {
  if (!authStore.token) return
  try {
    const res = await fetch('/api/notifications/telegram', {
      headers: { Authorization: `Bearer ${authStore.token}` },
    })
    if (res.ok) {
      const data = await res.json()
      telegramEnabled.value = !!data.telegram_enabled
    }
  } catch {
    // Silent fail: do not block dashboard
  }
}

onMounted(async () => {
  await monitorStore.refreshAll()
  restartPollTimer()
  checkTelegramStatus()
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})

watch(
  () => monitorStore.selectedTargetId,
  (newId, oldId) => {
    if (newId) {
      if (newId !== oldId) {
        monitorStore.fetchTargetStats(newId)
        monitorStore.fetchMetrics(newId, false)
        monitorStore.fetchTargetIncidents(newId)
      }
      restartPollTimer()
    }
  }
)

watch(
  () => monitorStore.selectedTarget?.polling_interval,
  (newInterval, oldInterval) => {
    if (newInterval && newInterval !== oldInterval) {
      restartPollTimer()
    }
  }
)

watch(isTelegramModalOpen, (open) => {
  if (!open) checkTelegramStatus()
})

function openCreateModal() {
  targetToEdit.value = null
  isCreateModalOpen.value = true
}

function openEditModal(target) {
  targetToEdit.value = target
  isManageModalOpen.value = false
  isCreateModalOpen.value = true
}

function openManageModal() {
  isManageModalOpen.value = true
}

function inspectTargetFromList(targetId) {
  monitorStore.selectTarget(targetId)
  activeSection.value = 'overview'
}

function applyCustomDateRange() {
  if (customFrom.value) {
    monitorStore.customDateFrom = customFrom.value
    monitorStore.customDateTo = customTo.value
    monitorStore.setTimeRange('custom')
    isCustomDateModalOpen.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-obs-bg text-obs-text flex">
    <!-- Left Sidebar -->
    <SidebarNavigation
      :activeSection="activeSection"
      :collapsed="sidebarCollapsed"
      :mobileOpen="mobileSidebarOpen"
      :telegramEnabled="telegramEnabled"
      @selectSection="(s) => (activeSection = s)"
      @toggleCollapse="sidebarCollapsed = !sidebarCollapsed"
      @closeMobile="mobileSidebarOpen = false"
      @openManageTargets="openManageModal"
      @openTelegramModal="isTelegramModalOpen = true"
    />

    <!-- Right Content Shell -->
    <div class="flex-1 min-w-0 flex flex-col">
      <Topbar
        :sectionTitle="currentSectionTitle"
        :telegramEnabled="telegramEnabled"
        @openMobileMenu="mobileSidebarOpen = true"
        @openCreateModal="openCreateModal"
        @openManageModal="openManageModal"
        @openTelegramModal="isTelegramModalOpen = true"
      />

      <main class="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Empty State: No Targets Configured -->
        <div
          v-if="monitorStore.targets.length === 0 && !monitorStore.loading"
          class="obs-card p-10 sm:p-12 text-center max-w-xl mx-auto my-12"
        >
          <div class="w-14 h-14 rounded-panel bg-mint-soft border border-mint-border text-mint mx-auto flex items-center justify-center mb-4">
            <Server :size="26" />
          </div>
          <h2 class="text-lg font-display font-bold text-obs-text mb-2">
            {{ localeStore.t('dashboard.emptyTitle') }}
          </h2>
          <p class="text-xs sm:text-sm text-obs-text-secondary max-w-md mx-auto mb-6 leading-relaxed">
            {{ localeStore.t('dashboard.emptyDesc') }}
          </p>
          <button
            @click="openCreateModal"
            class="inline-flex items-center gap-2 px-5 py-2.5 obs-btn-primary text-xs sm:text-sm"
          >
            <Plus :size="16" />
            {{ localeStore.t('dashboard.addTargetBtn') }}
          </button>
        </div>

        <!-- Active Content -->
        <template v-else>
          <!-- SECTION: OVERVIEW -->
          <div v-if="activeSection === 'overview'" class="space-y-6">
            <!-- Page Header -->
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2.5">
                  <h1 class="text-xl sm:text-2xl font-display font-bold tracking-tight text-obs-text truncate">
                    {{ monitorStore.selectedTarget?.name || 'Infrastructure Overview' }}
                  </h1>
                  <span class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-obs-surface text-obs-text-secondary border border-obs-border uppercase">
                    {{ monitorStore.selectedTarget?.type }}
                  </span>
                </div>
                <p class="text-xs font-mono text-obs-text-muted mt-1 truncate">
                  {{ monitorStore.selectedTarget?.host }}<span v-if="monitorStore.selectedTarget?.port">:{{ monitorStore.selectedTarget?.port }}</span>
                  · {{ localeStore.t('dashboard.intervalLabel') }} {{ monitorStore.selectedTarget?.polling_interval || 60 }}s
                </p>
              </div>

              <!-- Time Range Selector -->
              <div class="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
                <div class="inline-flex rounded-control bg-obs-surface border border-obs-border p-1 text-xs font-mono shrink-0">
                  <button
                    v-for="range in ['1h', '24h', '7d', 'mtd', 'ytd']"
                    :key="range"
                    @click="monitorStore.setTimeRange(range)"
                    class="px-3 py-1 rounded-lg uppercase transition-colors font-medium"
                    :class="
                      monitorStore.selectedTimeRange === range
                        ? 'bg-electric-soft text-electric border border-electric-border'
                        : 'text-obs-text-secondary hover:text-obs-text border border-transparent'
                    "
                  >
                    {{ range }}
                  </button>
                  <button
                    @click="isCustomDateModalOpen = true"
                    class="px-3 py-1 rounded-lg uppercase transition-colors font-medium flex items-center gap-1.5"
                    :class="
                      monitorStore.selectedTimeRange === 'custom'
                        ? 'bg-electric-soft text-electric border border-electric-border'
                        : 'text-obs-text-secondary hover:text-obs-text border border-transparent'
                    "
                  >
                    <Calendar :size="12" />
                    {{ localeStore.t('dashboard.customRangeBtn') }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Primary Status Banner -->
            <StatusBanner
              :target="monitorStore.selectedTarget"
              :stats="monitorStore.stats"
              :incidents="monitorStore.incidents"
            />

            <!-- KPI Cards -->
            <StatCard
              :stats="monitorStore.stats"
              :target="monitorStore.selectedTarget"
            />

            <!-- Resource & Latency Charts -->
            <ChartArea
              :target="monitorStore.selectedTarget"
              :metrics="monitorStore.metricsData"
              :scale="monitorStore.metricsScale"
              :loading="monitorStore.loading"
              :error="monitorStore.error"
              v-model:chartMode="monitorStore.chartMode"
            />

            <!-- Service & Port Health (50%) + Incident Log (50%) -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <ServiceMatrix :portMatrix="portMatrix" />
              <IncidentCard
                :incidents="monitorStore.incidents"
                :target="monitorStore.selectedTarget"
              />
            </div>

            <!-- Infrastructure Pulse -->
            <InfrastructurePulse
              :targets="monitorStore.targets"
              :selectedTargetId="monitorStore.selectedTargetId"
              :portMatrix="portMatrix"
              @selectTarget="(id) => monitorStore.selectTarget(id)"
            />
          </div>

          <!-- SECTION: SERVERS -->
          <div v-else-if="activeSection === 'servers'" class="space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 class="text-xl font-display font-bold text-obs-text">{{ localeStore.t('dashboard.serversTitle') }}</h1>
                <p class="text-xs text-obs-text-muted mt-0.5">
                  {{ localeStore.t('dashboard.serversDesc') }}
                </p>
              </div>
              <button @click="openCreateModal" class="inline-flex items-center gap-1.5 px-3.5 py-2 obs-btn-primary text-xs self-start">
                <Plus :size="14" /> {{ localeStore.t('dashboard.addServerBtn') }}
              </button>
            </div>

            <div v-if="serverTargets.length === 0" class="obs-card p-10 text-center text-xs font-mono text-obs-text-muted">
              {{ localeStore.t('dashboard.emptyServers') }}
            </div>
            <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <div
                v-for="srv in serverTargets"
                :key="srv.id"
                class="obs-card p-5 flex flex-col justify-between gap-4"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-control bg-obs-elevated border border-obs-border flex items-center justify-center text-electric shrink-0">
                      <Server :size="17" />
                    </div>
                    <div class="min-w-0">
                      <h3 class="text-sm font-semibold text-obs-text truncate">{{ srv.name }}</h3>
                      <p class="text-xs font-mono text-obs-text-muted truncate">{{ srv.host }}:{{ srv.port || 22 }}</p>
                    </div>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border shrink-0"
                    :class="
                      srv.status === 'ONLINE'
                        ? 'bg-mint-soft text-mint border-mint-border'
                        : srv.status === 'OFFLINE'
                        ? 'bg-coral-soft text-coral border-coral-border'
                        : 'bg-amberObs-soft text-amberObs border-amberObs-border'
                    "
                  >
                    {{ srv.status || 'PENDING' }}
                  </span>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-obs-border text-xs font-mono">
                  <span class="text-obs-text-muted">Polling: {{ srv.polling_interval }}s</span>
                  <button
                    @click="inspectTargetFromList(srv.id)"
                    class="inline-flex items-center gap-1 text-electric hover:underline font-sans font-medium"
                  >
                    {{ localeStore.t('dashboard.viewTelemetry') }} <ArrowRight :size="13" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- SECTION: WEBSITES & APIS -->
          <div v-else-if="activeSection === 'websites'" class="space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 class="text-xl font-display font-bold text-obs-text">{{ localeStore.t('dashboard.websitesTitle') }}</h1>
                <p class="text-xs text-obs-text-muted mt-0.5">
                  {{ localeStore.t('dashboard.websitesDesc') }}
                </p>
              </div>
              <button @click="openCreateModal" class="inline-flex items-center gap-1.5 px-3.5 py-2 obs-btn-primary text-xs self-start">
                <Plus :size="14" /> {{ localeStore.t('dashboard.addWebsiteBtn') }}
              </button>
            </div>

            <div v-if="websiteApiTargets.length === 0" class="obs-card p-10 text-center text-xs font-mono text-obs-text-muted">
              {{ localeStore.t('dashboard.emptyWebsites') }}
            </div>
            <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <div
                v-for="site in websiteApiTargets"
                :key="site.id"
                class="obs-card p-5 flex flex-col justify-between gap-4"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-control bg-obs-elevated border border-obs-border flex items-center justify-center text-mint shrink-0">
                      <Globe :size="17" />
                    </div>
                    <div class="min-w-0">
                      <h3 class="text-sm font-semibold text-obs-text truncate">{{ site.name }}</h3>
                      <p class="text-xs font-mono text-obs-text-muted truncate">{{ site.host }}</p>
                    </div>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border shrink-0"
                    :class="
                      site.status === 'ONLINE'
                        ? 'bg-mint-soft text-mint border-mint-border'
                        : site.status === 'OFFLINE'
                        ? 'bg-coral-soft text-coral border-coral-border'
                        : 'bg-amberObs-soft text-amberObs border-amberObs-border'
                    "
                  >
                    {{ site.status || 'PENDING' }}
                  </span>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-obs-border text-xs font-mono">
                  <span class="text-obs-text-muted uppercase">{{ site.type }} · {{ site.polling_interval }}s</span>
                  <button
                    @click="inspectTargetFromList(site.id)"
                    class="inline-flex items-center gap-1 text-electric hover:underline font-sans font-medium"
                  >
                    {{ localeStore.t('dashboard.viewAnalytics') }} <ArrowRight :size="13" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- SECTION: SERVICES & PORTS -->
          <div v-else-if="activeSection === 'services'" class="space-y-6">
            <div>
              <h1 class="text-xl font-display font-bold text-obs-text">
                {{ localeStore.t('dashboard.servicesTitle') }} — {{ monitorStore.selectedTarget?.name }}
              </h1>
              <p class="text-xs text-obs-text-muted mt-0.5">
                {{ localeStore.t('dashboard.servicesDesc') }}
              </p>
            </div>
            <ServiceMatrix :portMatrix="portMatrix" />
          </div>

          <!-- SECTION: INCIDENTS -->
          <div v-else-if="activeSection === 'incidents'" class="space-y-6">
            <div>
              <h1 class="text-xl font-display font-bold text-obs-text">
                {{ localeStore.t('dashboard.incidentsTitle') }} — {{ monitorStore.selectedTarget?.name }}
              </h1>
              <p class="text-xs text-obs-text-muted mt-0.5">
                {{ localeStore.t('dashboard.incidentsDesc') }}
              </p>
            </div>
            <IncidentCard
              :incidents="monitorStore.incidents"
              :target="monitorStore.selectedTarget"
            />
          </div>
        </template>
      </main>
    </div>

    <!-- Custom Date Range Modal -->
    <div
      v-if="isCustomDateModalOpen"
      @click.self="isCustomDateModalOpen = false"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div class="obs-card bg-obs-elevated border-obs-border-strong w-full max-w-sm p-5 shadow-obs-lg">
        <h3 class="text-sm font-display font-bold text-obs-text mb-1">{{ localeStore.t('dashboard.customModalTitle') }}</h3>
        <p class="text-xs text-obs-text-muted mb-4">{{ localeStore.t('dashboard.customModalDesc') }}</p>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-mono text-obs-text-secondary mb-1">{{ localeStore.t('dashboard.fromDate') }}</label>
            <input v-model="customFrom" type="date" class="w-full px-3 py-2 obs-input text-xs font-mono" />
          </div>
          <div>
            <label class="block text-xs font-mono text-obs-text-secondary mb-1">{{ localeStore.t('dashboard.toDate') }}</label>
            <input v-model="customTo" type="date" class="w-full px-3 py-2 obs-input text-xs font-mono" />
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 mt-5">
          <button @click="isCustomDateModalOpen = false" class="px-3.5 py-1.5 obs-btn-secondary text-xs">
            {{ localeStore.t('common.cancel') }}
          </button>
          <button
            @click="applyCustomDateRange"
            :disabled="!customFrom"
            class="px-4 py-1.5 obs-btn-primary text-xs disabled:opacity-50"
          >
            {{ localeStore.t('dashboard.applyBtn') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Existing Modals -->
    <TargetModal
      :isOpen="isCreateModalOpen"
      :targetToEdit="targetToEdit"
      @close="isCreateModalOpen = false"
      @saved="monitorStore.refreshAll"
    />

    <ManageTargetsModal
      :isOpen="isManageModalOpen"
      @close="isManageModalOpen = false"
      @openCreate="isManageModalOpen = false; openCreateModal()"
      @openEdit="openEditModal"
    />

    <TelegramAlertModal
      :isOpen="isTelegramModalOpen"
      @close="isTelegramModalOpen = false"
    />
  </div>
</template>
