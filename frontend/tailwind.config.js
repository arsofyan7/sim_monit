/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Midnight Observatory Design Tokens
        obs: {
          bg: 'var(--obs-bg)',
          surface: 'var(--obs-surface)',
          elevated: 'var(--obs-elevated)',
          border: 'var(--obs-border)',
          'border-strong': 'var(--obs-border-strong)',
          text: 'var(--obs-text-primary)',
          'text-secondary': 'var(--obs-text-secondary)',
          'text-muted': 'var(--obs-text-muted)',
        },
        mint: {
          DEFAULT: '#42D6B2',
          soft: 'rgba(66, 214, 178, 0.12)',
          border: 'rgba(66, 214, 178, 0.28)',
        },
        electric: {
          DEFAULT: '#659EFF',
          soft: 'rgba(101, 158, 255, 0.12)',
          border: 'rgba(101, 158, 255, 0.28)',
        },
        amberObs: {
          DEFAULT: '#F4B860',
          soft: 'rgba(244, 184, 96, 0.12)',
          border: 'rgba(244, 184, 96, 0.28)',
        },
        coral: {
          DEFAULT: '#FA7185',
          soft: 'rgba(250, 113, 133, 0.12)',
          border: 'rgba(250, 113, 133, 0.28)',
        },
        // Keep legacy aliases mapped cleanly so no existing utility breaks
        dark: {
          950: '#0B1220',
          900: '#141F30',
          850: '#141F30',
          800: '#19283B',
          700: '#26364D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        panel: '14px',
        control: '10px',
      },
      boxShadow: {
        obs: '0 4px 20px -4px rgba(3, 7, 18, 0.45)',
        'obs-lg': '0 16px 40px -8px rgba(3, 7, 18, 0.65)',
      },
    },
  },
  plugins: [],
}
