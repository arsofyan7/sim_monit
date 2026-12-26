<script setup>
import { ref } from 'vue'
import { X, Plus, Pencil, Trash2, SlidersHorizontal } from 'lucide-vue-next'
import { useMonitorStore } from '../stores/monitor'
import { useLocaleStore } from '../stores/locale'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'openCreate', 'openEdit'])

const monitorStore = useMonitorStore()
const localeStore = useLocaleStore()

const targetToDelete = ref(null)
const purgeHistory = ref(false)
const isDeleting = ref(false)

function promptDelete(target) {
  targetToDelete.value = target
  purgeHistory.value = false
}

async function confirmDelete() {
  if (!targetToDelete.value) return
  isDeleting.value = true
  try {
    await monitorStore.deleteTarget(targetToDelete.value.id, purgeHistory.value)
    targetToDelete.value = null
  } catch (err) {
    alert(err.message)
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    @click.self="emit('close')"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
  >
    <div class="obs-card bg-obs-surface border-obs-border-strong w-full max-w-4xl p-6 shadow-obs-lg overflow-hidden max-h-[90vh] flex flex-col">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-obs-border pb-4 mb-4">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-control bg-electric-soft border border-electric-border text-electric flex items-center justify-center shrink-0">
            <SlidersHorizontal :size="17" />
          </div>
          <div>
            <h2 class="text-base font-display font-bold text-obs-text">{{ localeStore.t('manageModal.title') }}</h2>
            <p class="text-xs font-mono text-obs-text-muted mt-0.5">
              {{ localeStore.t('manageModal.subtitle') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            @click="emit('openCreate')"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 obs-btn-primary text-xs"
          >
            <Plus :size="14" /> {{ localeStore.t('manageModal.addTarget') }}
          </button>
          <button
            @click="emit('close')"
            class="p-1.5 rounded-lg text-obs-text-secondary hover:text-obs-text hover:bg-obs-elevated"
            :aria-label="localeStore.t('targetModal.closeAria')"
          >
            <X :size="18" />
          </button>
        </div>
      </div>

      <!-- Targets Table -->
      <div class="overflow-x-auto flex-1">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-obs-border text-obs-text-muted font-mono uppercase text-[11px]">
              <th class="py-3 px-3 font-medium">{{ localeStore.t('manageModal.colName') }}</th>
              <th class="py-3 px-3 font-medium">{{ localeStore.t('manageModal.colType') }}</th>
              <th class="py-3 px-3 font-medium">{{ localeStore.t('manageModal.colHost') }}</th>
              <th class="py-3 px-3 font-medium">{{ localeStore.t('manageModal.colInterval') }}</th>
              <th class="py-3 px-3 font-medium">{{ localeStore.t('manageModal.colStatus') }}</th>
              <th class="py-3 px-3 text-right font-medium">{{ localeStore.t('manageModal.colAction') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-obs-border/70 font-mono">
            <tr v-if="monitorStore.targets.length === 0">
              <td colspan="6" class="py-10 text-center text-obs-text-muted">
                {{ localeStore.t('manageModal.empty') }}
              </td>
            </tr>
            <tr
              v-for="t in monitorStore.targets"
              :key="t.id"
              class="hover:bg-obs-elevated/60 transition-colors"
            >
              <td class="py-3 px-3 font-sans font-semibold text-obs-text">
                {{ t.name }}
              </td>
              <td class="py-3 px-3">
                <span class="px-2 py-0.5 rounded bg-obs-bg text-obs-text-secondary text-[10px] uppercase border border-obs-border">
                  {{ t.type }}
                </span>
              </td>
              <td class="py-3 px-3 text-obs-text-secondary max-w-[220px] truncate">
                {{ t.host }}<span v-if="t.port">:{{ t.port }}</span>
              </td>
              <td class="py-3 px-3 text-obs-text-secondary tabular-nums">
                {{ t.polling_interval }}s
              </td>
              <td class="py-3 px-3">
                <span
                  class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                  :class="{
                    'bg-mint-soft text-mint border-mint-border': t.status === 'ONLINE',
                    'bg-coral-soft text-coral border-coral-border': t.status === 'OFFLINE',
                    'bg-amberObs-soft text-amberObs border-amberObs-border': t.status === 'PENDING' || !t.status,
                  }"
                >
                  <span
                    class="w-1.5 h-1.5 rounded-full"
                    :class="{
                      'bg-mint': t.status === 'ONLINE',
                      'bg-coral': t.status === 'OFFLINE',
                      'bg-amberObs': t.status === 'PENDING' || !t.status,
                    }"
                  ></span>
                  {{ t.status || 'PENDING' }}
                </span>
              </td>
              <td class="py-3 px-3 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    @click="emit('openEdit', t)"
                    class="p-1.5 rounded-lg bg-obs-bg border border-obs-border text-obs-text-secondary hover:text-electric hover:border-electric-border transition"
                    :title="localeStore.t('manageModal.editAria')"
                    :aria-label="localeStore.t('manageModal.editAria')"
                  >
                    <Pencil :size="13" />
                  </button>
                  <button
                    @click="promptDelete(t)"
                    class="p-1.5 rounded-lg bg-obs-bg border border-obs-border text-obs-text-secondary hover:text-coral hover:border-coral-border transition"
                    :title="localeStore.t('manageModal.deleteAria')"
                    :aria-label="localeStore.t('manageModal.deleteAria')"
                  >
                    <Trash2 :size="13" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Delete Confirmation -->
      <div v-if="targetToDelete" class="mt-4 p-4 rounded-panel bg-coral-soft border border-coral-border">
        <div class="text-sm font-semibold text-coral">
          {{ localeStore.t('manageModal.confirmTitle', { name: targetToDelete.name }) }}
        </div>
        <p class="text-xs text-obs-text-secondary mt-1">
          {{ localeStore.t('manageModal.confirmDesc') }}
        </p>

        <label class="flex items-center gap-2 mt-2.5 text-xs font-mono text-obs-text cursor-pointer">
          <input type="checkbox" v-model="purgeHistory" class="rounded bg-obs-bg border-obs-border text-coral focus:ring-0" />
          {{ localeStore.t('manageModal.purgeLabel') }}
        </label>

        <div class="flex items-center justify-end gap-2 mt-3">
          <button @click="targetToDelete = null" class="px-3 py-1.5 obs-btn-secondary text-xs">
            {{ localeStore.t('common.cancel') }}
          </button>
          <button
            @click="confirmDelete"
            :disabled="isDeleting"
            class="px-3.5 py-1.5 rounded-control bg-coral text-white text-xs font-semibold hover:brightness-110 transition disabled:opacity-50"
          >
            {{ isDeleting ? localeStore.t('common.deleting') : localeStore.t('manageModal.confirmDeleteBtn') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
