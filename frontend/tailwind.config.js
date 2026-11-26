/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        app: 'var(--background)',
        surface: 'var(--surface)',
        'surface-secondary': 'var(--surface-secondary)',
        'surface-hover': 'var(--surface-hover)',
        ink: 'var(--text-primary)',
        'ink-secondary': 'var(--text-secondary)',
        'ink-muted': 'var(--text-muted)',
        token: 'var(--border)',
        brand: 'var(--brand-primary)',
        'brand-secondary': 'var(--brand-secondary)',
        'brand-fg': 'var(--brand-fg)',
        accent: 'var(--accent)',
        'accent-fg': 'var(--accent-fg)',
        navy: {
          900: '#0B132B',
          800: '#1C2541',
          700: '#3A506B',
        },
        forest: {
          900: '#0F2A1D',
          800: '#1B4332',
          700: '#2D6A4F',
          600: '#40916C',
          500: '#52B788',
        },
        emerald: {
          500: '#10B981',
          600: '#059669',
        },
        aqi: {
          good: '#10B981',
          satisfactory: '#84CC16',
          moderate: '#F59E0B',
          poor: '#F97316',
          verypoor: '#EF4444',
          severe: '#7F1D1D',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
