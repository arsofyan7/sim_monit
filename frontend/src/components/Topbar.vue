<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Menu,
  ChevronDown,
  Search,
  RefreshCw,
  Send,
  Sun,
  Moon,
  LogOut,
  Plus,
  SlidersHorizontal,
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useMonitorStore } from '../stores/monitor'
import { useThemeStore } from '../stores/theme'
import { useLocaleStore } from '../stores/locale'

const props = defineProps({
  sectionTitle: { type: String, default: 'Overview' },
  telegramEnabled: { type: Boolean, default: false },
})

const emit = defineEmits([
  'openMobileMenu',
  'openCreateModal',
  'openManageModal',
  'openTelegramModal',
])

const authStore = useAuthStore()
const monitorStore = useMonitorStore()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const router = useRouter()

const dropdownOpen = ref(false)
const dropdownRef = ref(null)
const targetSearch = ref('')

const filteredTargets = computed(() => {
  const q = targetSearch.value.trim().toLowerCase()
  if (!q) return monitorStore.targets
  return monitorStore.targets.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.host.toLowerCase().includes(q) ||
      t.type.toLowerCase().includes(q)
  )
})

const lastUpdatedText = computed(() => {
  const ts = monitorStore.stats?.last_updated || monitorStore.lastFetchedAt
  if (!ts) return localeStore.t('common.noData')
  const d = new Date(ts)
  if (isNaN(d.getTime())) return localeStore.t('common.noData')
  return d.toLocaleTimeString(localeStore.dateLocale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

function handleSelectTarget(id) {
  monitorStore.selectTarget(id)
  dropdownOpen.value = false
  targetSearch.value = ''
}

function handleManualRefresh() {
  if (monitorStore.refreshing) return
  monitorStore.refreshAll(true)
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}

function handleClickOutside(e) {
  if (dropdownRef.value && !dropdownRef.value.contains(e.target)) {
    dropdownOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleClickOutside))
onUnmounted(() => document.removeEventListener('click', handleClickOutside))
</script>

<template>
  <header class="sticky top-0 z-30 h-16 bg-obs-bg/90 backdrop-blur-md border-b border-obs-border px-4 sm:px-6 flex items-center justify-between gap-3">
    <!-- Left: Mobile Menu + Page Breadcrumb + Target Selector -->
    <div class="flex items-center gap-3 min-w-0">
      <button
        @click="emit('openMobileMenu')"
        class="lg:hidden p-2 rounded-control bg-obs-surface border border-obs-border text-obs-text-secondary hover:text-obs-text"
        :aria-label="localeStore.t('nav.openMenu')"
      >
        <Menu :size="18" />
      </button>

      <div class="hidden sm:flex items-center gap-2 text-xs text-obs-text-muted shrink-0">
        <span class="font-medium text-obs-text-secondary">SIM_MONIT</span>
        <span>/</span>
        <span class="font-semibold text-obs-text">{{ sectionTitle }}</span>
      </div>

      <!-- Target Selector Dropdown -->
      <div class="relative" ref="dropdownRef" v-if="monitorStore.targets.length > 0">
        <button
          @click="dropdownOpen = !dropdownOpen"
          class="flex items-center gap-2 px-3 py-1.5 rounded-control bg-obs-surface border border-obs-border hover:border-obs-border-strong transition-colors text-xs sm:text-sm"
          aria-haspopup="listbox"
          :aria-expanded="dropdownOpen"
        >
          <span
            class="w-2 h-2 rounded-full shrink-0"
            :class="{
              'bg-mint': monitorStore.selectedTarget?.status === 'ONLINE',
              'bg-coral': monitorStore.selectedTarget?.status === 'OFFLINE',
              'bg-amberObs': monitorStore.selectedTarget?.status === 'PENDING' || !monitorStore.selectedTarget?.status,
            }"
          ></span>
          <span class="font-medium text-obs-text max-w-[130px] sm:max-w-[200px] truncate">
            {{ monitorStore.selectedTarget?.name || localeStore.t('topbar.selectTarget') }}
          </span>
          <span class="hidden md:inline-block text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-obs-elevated text-obs-text-secondary border border-obs-border">
            {{ monitorStore.selectedTarget?.type }}
          </span>
          <ChevronDown
            :size="14"
            class="text-obs-text-muted transition-transform duration-150"
            :class="{ 'rotate-180': dropdownOpen }"
          />
        </button>

        <!-- Dropdown Panel -->
        <div
          v-if="dropdownOpen"
          class="absolute left-0 mt-2 w-80 max-w-[90vw] rounded-panel bg-obs-elevated border border-obs-border-strong shadow-obs-lg py-2 z-50"
        >
          <div class="px-3 pb-2 border-b border-obs-border">
            <div class="relative">
              <Search :size="13" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-obs-text-muted" />
              <input
                v-model="targetSearch"
                type="text"
                :placeholder="localeStore.t('topbar.searchTargetPlaceholder')"
                class="w-full pl-8 pr-3 py-1.5 text-xs obs-input"
              />
            </div>
          </div>

          <div class="max-h-64 overflow-y-auto py-1">
            <div v-if="filteredTargets.length === 0" class="px-3 py-4 text-center text-xs text-obs-text-muted font-mono">
              {{ localeStore.t('topbar.targetNotFound') }}
            </div>
            <button
              v-for="t in filteredTargets"
              :key="t.id"
              @click="handleSelectTarget(t.id)"
              class="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors"
              :class="
                monitorStore.selectedTargetId === t.id
                  ? 'bg-electric-soft text-electric'
                  : 'text-obs-text hover:bg-obs-surface'
              "
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span
                  class="w-2 h-2 rounded-full shrink-0"
                  :class="{
                    'bg-mint': t.status === 'ONLINE',
                    'bg-coral': t.status === 'OFFLINE',
                    'bg-amberObs': t.status === 'PENDING' || !t.status,
                  }"
                ></span>
                <div class="min-w-0">
                  <div class="font-medium truncate">{{ t.name }}</div>
                  <div class="text-[10px] font-mono text-obs-text-muted truncate">{{ t.host }}</div>
                </div>
              </div>
              <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-obs-bg text-obs-text-secondary border border-obs-border shrink-0">
                {{ t.type }}
              </span>
            </button>
          </div>

          <div class="border-t border-obs-border pt-2 mt-1 px-2 flex gap-2">
            <button
              @click="emit('openCreateModal'); dropdownOpen = false"
              class="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 px-2 rounded-control bg-mint-soft text-mint border border-mint-border font-medium hover:brightness-110 transition"
            >
              <Plus :size="13" />
              {{ localeStore.t('topbar.addBtn') }}
            </button>
            <button
              @click="emit('openManageModal'); dropdownOpen = false"
              class="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 px-2 rounded-control obs-btn-secondary font-medium"
            >
              <SlidersHorizontal :size="13" />
              {{ localeStore.t('topbar.manageBtn') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: Sync Status, Refresh, Telegram, Theme, User -->
    <div class="flex items-center gap-2 shrink-0">
      <!-- Live / Stale Indicator -->
      <div
        v-if="monitorStore.selectedTarget"
        class="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-control bg-obs-surface border border-obs-border text-[11px] font-mono"
        :title="monitorStore.isStale ? localeStore.t('topbar.syncStaleTitle') : localeStore.t('topbar.syncOkTitle')"
      >
        <span class="relative flex h-2 w-2">
          <span
            v-if="!monitorStore.isStale"
            class="obs-live-ring absolute inline-flex h-full w-full rounded-full bg-mint"
          ></span>
          <span
            class="relative inline-flex rounded-full h-2 w-2"
            :class="monitorStore.isStale ? 'bg-amberObs' : 'bg-mint'"
          ></span>
        </span>
        <span :class="monitorStore.isStale ? 'text-amberObs' : 'text-obs-text-secondary'">
          {{ monitorStore.isStale ? 'STALE' : 'SYNC' }} · {{ lastUpdatedText }}
        </span>
      </div>

      <!-- Manual Refresh -->
      <button
        v-if="monitorStore.selectedTarget"
        @click="handleManualRefresh"
        :disabled="monitorStore.refreshing"
        :title="localeStore.t('topbar.refreshTitle')"
        :aria-label="localeStore.t('topbar.refreshAria')"
        class="p-2 rounded-control obs-btn-secondary text-obs-text-secondary hover:text-obs-text disabled:opacity-50"
      >
        <RefreshCw :size="15" :class="{ 'animate-spin text-electric': monitorStore.refreshing }" />
      </button>

      <!-- Telegram Alert Trigger -->
      <button
        @click="emit('openTelegramModal')"
        :title="localeStore.t('topbar.telegramTitle')"
        class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-control text-xs font-medium bg-electric-soft text-electric border border-electric-border hover:brightness-110 transition"
      >
        <Send :size="14" />
        <span class="hidden md:inline">Telegram</span>
        <span
          v-if="telegramEnabled"
          class="w-1.5 h-1.5 rounded-full bg-mint"
          :title="localeStore.t('nav.telegramActiveTitle')"
        ></span>
      </button>

      <!-- Language Switcher (ID / EN) -->
      <div
        class="inline-flex rounded-control bg-obs-surface border border-obs-border p-0.5 text-[11px] font-mono"
        :title="localeStore.t('topbar.langSwitchTitle')"
      >
        <button
          @click="localeStore.setLocale('id')"
          class="px-2 py-1 rounded-lg transition-colors font-semibold"
          :class="localeStore.isId ? 'bg-electric-soft text-electric' : 'text-obs-text-muted hover:text-obs-text'"
        >
          ID
        </button>
        <button
          @click="localeStore.setLocale('en')"
          class="px-2 py-1 rounded-lg transition-colors font-semibold"
          :class="localeStore.isEn ? 'bg-electric-soft text-electric' : 'text-obs-text-muted hover:text-obs-text'"
        >
          EN
        </button>
      </div>

      <!-- Theme Toggle -->
      <button
        @click="themeStore.toggleTheme"
        :title="themeStore.isDark ? localeStore.t('topbar.themeToLight') : localeStore.t('topbar.themeToDark')"
        :aria-label="localeStore.t('topbar.themeAria')"
        class="p-2 rounded-control obs-btn-secondary text-obs-text-secondary hover:text-obs-text"
      >
        <Sun v-if="themeStore.isDark" :size="15" />
        <Moon v-else :size="15" />
      </button>

      <!-- User Profile & Logout -->
      <div class="flex items-center gap-2 pl-2 border-l border-obs-border">
        <div class="w-8 h-8 rounded-control bg-electric-soft border border-electric-border text-electric flex items-center justify-center font-display font-bold text-xs">
          {{ authStore.user?.name ? authStore.user.name.charAt(0).toUpperCase() : 'U' }}
        </div>
        <div class="hidden md:block text-left leading-tight">
          <div class="text-xs font-semibold text-obs-text truncate max-w-[110px]">
            {{ authStore.user?.name || 'User' }}
          </div>
          <div class="text-[10px] font-mono text-obs-text-muted truncate max-w-[110px]">
            {{ authStore.user?.email || '' }}
          </div>
        </div>
        <button
          @click="handleLogout"
          :title="localeStore.t('topbar.logoutTitle')"
          :aria-label="localeStore.t('topbar.logoutAria')"
          class="p-1.5 rounded-control text-obs-text-secondary hover:text-coral hover:bg-coral-soft transition-colors"
        >
          <LogOut :size="15" />
        </button>
      </div>
    </div>
  </header>
</template>
