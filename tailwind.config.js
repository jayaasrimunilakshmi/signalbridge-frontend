/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sb: {
          navy: '#0D1B34',
          midnight: '#060D1A',
          obsidian: '#030712',
          blue: '#2563EB',
          cyan: '#06B6D4',
          sky: '#38BDF8',
          red: '#DC2626',
          amber: '#F59E0B',
          success: '#16A34A',
          bg: '#F4F7FB',
          text: '#111827',
          muted: '#4B5565',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(6, 13, 26, 0.24)',
        card: '0 4px 24px rgba(13, 27, 52, 0.06)',
        glow: '0 0 32px rgba(56, 189, 248, 0.22)',
      },
    },
  },
  plugins: [],
};
