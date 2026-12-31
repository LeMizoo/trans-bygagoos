// Pétrole du logo ByGagoos : remplace l'indigo de l'ancienne version dans toute l'interface.
const petrole = {
  50: '#EDF7F6', 100: '#D3EBE9', 200: '#A9D6D3', 300: '#74BAB6', 400: '#419A96', 500: '#1F7F7C',
  600: '#0F6563', 700: '#0C5150', 800: '#0A4141', 900: '#093536', 950: '#051F20',
};

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    // Espaces flotte et coopérative, servis par ce même site.
    '../flotte-web/src/**/*.{ts,tsx}',
    '../coop-web/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: petrole,
        indigo: petrole,
        taxi: { DEFAULT: '#F7BE16', clair: '#FFF4D1', vif: '#FFCF3F', fonce: '#7A5600' },
        encre: { DEFAULT: '#14191C', doux: '#22292D' },
      },
      fontFamily: { titre: ['Archivo', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
