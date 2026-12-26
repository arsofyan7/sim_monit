<script setup>
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { BarChart3, AlertCircle } from 'lucide-vue-next'
import { useThemeStore } from '../stores/theme'
import { useLocaleStore } from '../stores/locale'

const themeStore = useThemeStore()
const localeStore = useLocaleStore()

const props = defineProps({
  target: { type: Object, default: null },
  metrics: { type: Array, default: () => [] },
  scale: { type: String, default: 'Raw Data' },
  chartMode: { type: String, default: 'stacked' },
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
})

const emit = defineEmits(['update:chartMode'])

const isServerType = computed(() => props.target?.type === 'server')

const categories = computed(() => {
  if (!props.metrics || props.metrics.length === 0) return []

  let spansMultipleDays = false
  if (props.metrics.length > 1) {
    const first = new Date(props.metrics[0].timestamp)
    const last = new Date(props.metrics[props.metrics.length - 1].timestamp)
    spansMultipleDays = last - first > 24 * 3600 * 1000
  }

  return props.metrics.map((m) => {
    const d = new Date(m.timestamp)
    if (props.scale === 'Daily Avg') {
      return d.toLocaleDateString(localeStore.dateLocale, { month: 'short', day: 'numeric' })
    }
    if (props.scale === 'Hourly Avg' || spansMultipleDays) {
      return `${d.toLocaleDateString(localeStore.dateLocale, { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(localeStore.dateLocale, { hour: '2-digit', minute: '2-digit' })}`
    }
    return d.toLocaleTimeString(localeStore.dateLocale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  })
})

const gridColor = computed(() => (themeStore.isDark ? '#26364D' : '#E2E8F0'))
const labelColor = computed(() => (themeStore.isDark ? '#64748B' : '#475569'))
const legendColor = computed(() => (themeStore.isDark ? '#95A5BA' : '#475569'))

// SERVER CHARTS: Split into Compute/Storage (%) and Network/Latency
const serverComputeSeries = computed(() => {
  if (!props.metrics.length) return []
  return [
    {
      name: 'CPU Usage (%)',
      data: props.metrics.map((m) => Number((m.cpu_pct || 0).toFixed(1))),
      color: '#FA7185',
    },
    {
      name: 'RAM Usage (%)',
      data: props.metrics.map((m) => Number((m.ram_pct || 0).toFixed(1))),
      color: '#659EFF',
    },
    {
      name: 'Disk Usage (%)',
      data: props.metrics.map((m) => Number((m.disk_pct || 0).toFixed(1))),
      color: '#42D6B2',
    },
  ]
})

const serverNetworkLatencySeries = computed(() => {
  if (!props.metrics.length) return []
  return [
    {
      name: 'Response Time (ms)',
      data: props.metrics.map((m) => Number((m.latency_ms || 0).toFixed(1))),
      color: '#F4B860',
    },
    {
      name: 'Network Speed (MB/s)',
      data: props.metrics.map((m) => Number((m.network_speed || 0).toFixed(2))),
      color: '#42D6B2',
    },
  ]
})

// HTTP / API / DB SERIES
const endpointSeries = computed(() => {
  if (!props.metrics.length) return []

  if (props.chartMode === 'stacked') {
    return [
      {
        name: 'DNS Lookup (ms)',
        data: props.metrics.map((m) =>
          Number((m.details?.dns_lookup_ms ?? (m.latency_ms > 0 ? m.latency_ms * 0.1 : 0)).toFixed(1))
        ),
        color: '#8B5CF6',
      },
      {
        name: 'TCP Connect (ms)',
        data: props.metrics.map((m) =>
          Number((m.details?.tcp_connect_ms ?? (m.latency_ms > 0 ? m.latency_ms * 0.15 : 0)).toFixed(1))
        ),
        color: '#659EFF',
      },
      {
        name: 'TLS Handshake (ms)',
        data: props.metrics.map((m) =>
          Number((m.details?.tls_handshake_ms ?? (m.latency_ms > 0 ? m.latency_ms * 0.25 : 0)).toFixed(1))
        ),
        color: '#38BDF8',
      },
      {
        name: 'TTFB (ms)',
        data: props.metrics.map((m) =>
          Number((m.details?.ttfb_ms ?? (m.latency_ms > 0 ? m.latency_ms * 0.35 : 0)).toFixed(1))
        ),
        color: '#42D6B2',
      },
      {
        name: 'Download (ms)',
        data: props.metrics.map((m) =>
          Number((m.details?.content_download_ms ?? (m.latency_ms > 0 ? m.latency_ms * 0.15 : 0)).toFixed(1))
        ),
        color: '#F4B860',
      },
    ]
  }

  return [
    {
      name: 'Latency (ms)',
      data: props.metrics.map((m) => Number((m.latency_ms || 0).toFixed(1))),
      color: '#659EFF',
    },
    {
      name: 'Max Latency (ms)',
      data: props.metrics.map((m) => Number((m.max_latency_ms || m.latency_ms || 0).toFixed(1))),
      color: '#F4B860',
    },
  ]
})

function buildBaseOptions(extra = {}) {
  return {
    chart: {
      type: 'area',
      fontFamily: 'Inter, sans-serif',
      toolbar: { show: false },
      background: 'transparent',
      animations: { enabled: false },
      ...(extra.chart || {}),
    },
    theme: { mode: themeStore.isDark ? 'dark' : 'light' },
    stroke: {
      curve: 'smooth',
      width: 2,
      ...(extra.stroke || {}),
    },
    fill: {
      type: 'gradient',
      gradient: {
        shade: themeStore.isDark ? 'dark' : 'light',
        type: 'vertical',
        shadeIntensity: 0.35,
        opacityFrom: extra.stacked ? 0.55 : 0.25,
        opacityTo: 0.02,
        stops: [0, 95, 100],
      },
    },
    dataLabels: { enabled: false },
    grid: {
      borderColor: gridColor.value,
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    xaxis: {
      categories: categories.value,
      tickAmount: 6,
      labels: {
        style: {
          colors: labelColor.value,
          fontSize: '11px',
          fontFamily: 'JetBrains Mono, monospace',
        },
        rotate: 0,
      },
      axisBorder: { color: gridColor.value },
      axisTicks: { color: gridColor.value },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      labels: { colors: legendColor.value },
      fontSize: '12px',
      markers: { radius: 3 },
    },
    tooltip: {
      theme: themeStore.isDark ? 'dark' : 'light',
      x: { show: true },
      ...(extra.tooltip || {}),
    },
    ...(extra.yaxis ? { yaxis: extra.yaxis } : {}),
  }
}

const serverComputeOptions = computed(() =>
  buildBaseOptions({
    chart: { height: 290 },
    yaxis: {
      min: 0,
      max: 100,
      title: {
        text: localeStore.t('chart.usageAxis'),
        style: { color: labelColor.value, fontSize: '11px', fontWeight: 500 },
      },
      labels: {
        style: { colors: labelColor.value, fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' },
        formatter: (v) => `${v.toFixed(0)}%`,
      },
    },
    tooltip: {
      y: { formatter: (val) => (val != null ? `${val} %` : '') },
    },
  })
)

const serverNetLatencyOptions = computed(() =>
  buildBaseOptions({
    chart: { height: 290 },
    yaxis: [
      {
        seriesName: 'Response Time (ms)',
        title: {
          text: localeStore.t('chart.latencyAxis'),
          style: { color: '#F4B860', fontSize: '11px', fontWeight: 500 },
        },
        labels: {
          style: { colors: '#F4B860', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' },
          formatter: (v) => `${v.toFixed(0)} ms`,
        },
      },
      {
        opposite: true,
        seriesName: 'Network Speed (MB/s)',
        title: {
          text: localeStore.t('chart.networkAxis'),
          style: { color: '#42D6B2', fontSize: '11px', fontWeight: 500 },
        },
        labels: {
          style: { colors: '#42D6B2', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' },
          formatter: (v) => `${v.toFixed(2)} MB/s`,
        },
      },
    ],
    tooltip: {
      y: {
        formatter: (val, opts) => {
          if (val == null) return ''
          const name = opts?.w?.globals?.seriesNames?.[opts?.seriesIndex] || ''
          return name.includes('Network') ? `${val} MB/s` : `${val} ms`
        },
      },
    },
  })
)

const endpointChartOptions = computed(() => {
  const isStacked = props.chartMode === 'stacked'
  return buildBaseOptions({
    stacked: isStacked,
    chart: { height: 320, stacked: isStacked },
    yaxis: {
      title: {
        text: localeStore.t('chart.latencyAxis'),
        style: { color: labelColor.value, fontSize: '11px', fontWeight: 500 },
      },
      labels: {
        style: { colors: labelColor.value, fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' },
        formatter: (v) => `${v.toFixed(0)} ms`,
      },
    },
    tooltip: {
      y: { formatter: (val) => (val != null ? `${val} ms` : '') },
    },
  })
})
</script>

<template>
  <section class="obs-card p-5 relative">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-obs-border mb-4">
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-display font-bold text-obs-text">
            {{ isServerType ? localeStore.t('chart.serverTitle') : localeStore.t('chart.endpointTitle') }}
          </h3>
          <span class="px-2 py-0.5 text-[10px] font-mono rounded-full bg-obs-bg text-electric border border-obs-border">
            {{ scale }}
          </span>
        </div>
        <p class="text-xs text-obs-text-muted mt-0.5">
          {{
            isServerType
              ? localeStore.t('chart.serverSubtitle')
              : localeStore.t('chart.endpointSubtitle')
          }}
        </p>
      </div>

      <div v-if="!isServerType" class="inline-flex rounded-control bg-obs-bg border border-obs-border p-0.5 text-xs font-mono self-start sm:self-auto">
        <button
          @click="emit('update:chartMode', 'stacked')"
          class="px-3 py-1 rounded-lg transition-colors font-medium"
          :class="
            chartMode === 'stacked'
              ? 'bg-electric-soft text-electric border border-electric-border'
              : 'text-obs-text-secondary hover:text-obs-text'
          "
        >
          {{ localeStore.t('chart.stackedArea') }}
        </button>
        <button
          @click="emit('update:chartMode', 'line')"
          class="px-3 py-1 rounded-lg transition-colors font-medium"
          :class="
            chartMode === 'line'
              ? 'bg-electric-soft text-electric border border-electric-border'
              : 'text-obs-text-secondary hover:text-obs-text'
          "
        >
          {{ localeStore.t('chart.lineChart') }}
        </button>
      </div>
    </div>

    <!-- Loading Skeleton Overlay -->
    <div
      v-if="loading"
      class="h-[320px] flex flex-col items-center justify-center gap-3 text-obs-text-secondary font-mono text-xs"
    >
      <div class="w-8 h-8 rounded-full border-2 border-obs-border border-t-electric animate-spin"></div>
      <span>{{ localeStore.t('chart.loadingMetrics') }}</span>
    </div>

    <!-- Error State -->
    <div
      v-else-if="error"
      class="h-[320px] flex flex-col items-center justify-center text-center gap-2 text-coral"
    >
      <AlertCircle :size="28" />
      <p class="text-sm font-semibold">{{ localeStore.t('chart.loadFailed') }}</p>
      <p class="text-xs font-mono text-obs-text-muted">{{ error }}</p>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="metrics.length === 0"
      class="h-[320px] flex flex-col items-center justify-center text-center text-obs-text-muted gap-2"
    >
      <BarChart3 :size="32" class="text-obs-text-muted/60" />
      <span class="text-sm font-medium text-obs-text-secondary">{{ localeStore.t('chart.emptyTitle') }}</span>
      <span class="text-xs font-mono">{{ localeStore.t('chart.emptyDesc') }}</span>
    </div>

    <!-- Server: Dual Panel (Compute/Storage % + Network/Latency) -->
    <div v-else-if="isServerType" class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div class="p-4 rounded-panel bg-obs-bg/50 border border-obs-border">
        <div class="text-xs font-semibold text-obs-text mb-2">{{ localeStore.t('chart.computePanelTitle') }}</div>
        <VueApexCharts
          type="area"
          height="290"
          :options="serverComputeOptions"
          :series="serverComputeSeries"
        />
      </div>

      <div class="p-4 rounded-panel bg-obs-bg/50 border border-obs-border">
        <div class="text-xs font-semibold text-obs-text mb-2">{{ localeStore.t('chart.netLatencyPanelTitle') }}</div>
        <VueApexCharts
          type="area"
          height="290"
          :options="serverNetLatencyOptions"
          :series="serverNetworkLatencySeries"
        />
      </div>
    </div>

    <!-- Website / API / DB: Single Focused Latency Chart -->
    <div v-else>
      <VueApexCharts
        type="area"
        height="320"
        :options="endpointChartOptions"
        :series="endpointSeries"
      />
    </div>
  </section>
</template>
