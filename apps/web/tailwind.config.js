/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Adyapan brand
        brand: {
          50: '#FFF4EC',
          100: '#FFE4CF',
          200: '#FFC89E',
          300: '#FFAA6B',
          400: '#FF8E3C',
          500: '#FF7417', // primary orange
          600: '#E85F08',
          700: '#BC4A07',
          800: '#953B0C',
          900: '#78320F',
        },
        ink: {
          DEFAULT: '#1A1A1A',
          soft: '#3A3A3A',
          muted: '#6B6B6B',
        },
        paper: '#FBF8F4', // warm off-white page background
        card: '#FFFFFF',
        beige: {
          200: '#EFE7DC',
          300: '#E3D7C6',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(26,26,26,0.04), 0 8px 24px rgba(26,26,26,0.04)',
      },
    },
  },
  plugins: [],
};
