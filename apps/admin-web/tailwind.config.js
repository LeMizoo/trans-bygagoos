// Couleurs du site : crème, sable, vert forêt, et la terre rouge des routes de Madagascar comme accent.
// « indigo » reste le nom employé dans les pages de gestion ; il désigne désormais le vert forêt.
const foret = {
  50: '#EFF5F2', 100: '#D9E7E1', 200: '#B2CFC5', 300: '#83B0A1', 400: '#548D7C', 500: '#34705F',
  600: '#235648', 700: '#1A443A', 800: '#13302A', 900: '#0E2520', 950: '#081713',
};
const terre = {
  50: '#FDF3EB', 100: '#FAE2D0', 200: '#F6C5A2', 300: '#F7AC78', 400: '#F79A5C', 500: '#D6611D',
  600: '#BA4A0C', 700: '#9E3D0A', 800: '#7F320B', 900: '#5E270C', 950: '#371404',
};
// Gris chauds dans les clairs, verts dans les sombres : le mode sombre garde la même famille.
const pierre = {
  50: '#FAF7F2', 100: '#F3EEE5', 200: '#E9E2D6', 300: '#DAD1C2', 400: '#948C7F', 500: '#6A6A62',
  600: '#50605A', 700: '#2F4640', 800: '#1A2F2A', 900: '#132521', 950: '#0C1A17',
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
        primary: foret,
        indigo: foret,
        orange: terre,
        terre: { DEFAULT: terre[600], fonce: terre[700], clair: terre[400], pale: terre[50] },
        gray: pierre,
        slate: pierre,
        creme: '#FAF7F2',
        sable: '#F6F1E9',
        taxi: { DEFAULT: '#F7BE16', clair: '#FDF3D9', vif: '#FFCF3F', fonce: '#7A5600' },
        encre: { DEFAULT: '#13302A', doux: '#1D443B' },
      },
      borderRadius: { lg: '0.75rem', xl: '1rem', '2xl': '1.5rem', '3xl': '2rem' },
      boxShadow: {
        sm: '0 1px 2px rgba(19,48,42,.06)',
        md: '0 10px 24px -14px rgba(19,48,42,.35)',
        lg: '0 18px 36px -22px rgba(19,48,42,.45)',
        carte: '0 24px 50px -36px rgba(19,48,42,.5)',
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        titre: ['Outfit', 'system-ui', 'sans-serif'],
        accent: ['Fraunces', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
