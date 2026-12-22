/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        glacial: ["'Glacial Indifference'", "'Inter'", 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ["'Inter'", 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          black: '#07080a',
          surface: '#0e1115',
          panel: '#151921',
          border: '#1f2630',
          accent: '#38e1ff',
          violet: '#7c5cff',
          text: '#f5f7fa',
          muted: '#9aa3af',
        },
      },
      spacing: {
        18: '4.5rem',
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
      },
      boxShadow: {
        neon: '0 0 24px rgba(56, 225, 255, 0.14), inset 0 1px 0 rgba(255,255,255,0.06)',
        'neon-hover': '0 0 36px rgba(56, 225, 255, 0.22), inset 0 1px 0 rgba(255,255,255,0.08)',
        panel: '0 20px 50px -10px rgba(0,0,0,0.55)',
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out both',
        'fade-in': 'fadeIn 0.4s ease-out both',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
