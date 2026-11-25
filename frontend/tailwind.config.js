/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pranvyra: {
          canvas: '#F7F9F6',
          card: '#FFFFFF',
          secondary: '#F0F4F0',
          border: '#E3EAE5',
          muted: '#EAF0EC',
          brand: '#164E48',
          teal: '#247C70',
          darkTeal: '#103B36',
          mutedGreen: '#47716B',
          accent: '#B8E36A',
          accentHover: '#A6D451',
          ink: '#172321',
          inkSecondary: '#64736F',
          inkMuted: '#899691',
        },
        navy: {
          900: '#0B132B',
          800: '#1C2541',
          700: '#3A506B',
        },
        forest: {
          900: '#103B36',
          800: '#164E48',
          700: '#247C70',
          600: '#47716B',
          500: '#52B788',
        },
        aqi: {
          good: '#16A34A',
          satisfactory: '#84CC16',
          moderate: '#EAB308',
          poor: '#F97316',
          verypoor: '#DC2626',
          severe: '#7F1D1D',
          info: '#2563EB',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
