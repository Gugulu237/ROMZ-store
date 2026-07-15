/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'romz-red': '#BE112C',
        'romz-red-dark': '#A1162E',
        'romz-red-bright': '#FA012B',
        'romz-white': '#FFFFFF',
        'romz-gray-bg': '#F8F8F8',
        'romz-surface': '#121212',
        'romz-text-dark': '#1A1A1A',
        'romz-text-gray': '#666666',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        headline: [
          '"Proxima Nova Extra Condensed"',
          '"Proxima Nova ExtraCondensed"',
          '"Proxima Nova Condensed"',
          'Oswald',
          '"Arial Narrow"',
          'sans-serif',
        ],
        alternate: ['Pacifico', '"Brush Script MT"', 'cursive'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      borderRadius: {
        luxe: '2rem',
        luxeLg: '3rem',
      },
      boxShadow: {
        glowGold: '0 0 0 1px rgba(198, 161, 91, 0.30), 0 12px 40px rgba(0,0,0,0.55)',
        soft: '0 16px 50px rgba(0,0,0,0.50)',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      },
      keyframes: {
        pulseDot: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.65' },
          '50%': { transform: 'scale(1.12)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' },
        },
        spin3d: {
          '0%': { transform: 'perspective(800px) rotateY(0deg)' },
          '100%': { transform: 'perspective(800px) rotateY(360deg)' },
        },
      },
      animation: {
        pulseDot: 'pulseDot 1.4s ease-in-out infinite',
        shimmer: 'shimmer 6s ease-in-out infinite',
        spin3d: 'spin3d 8s linear infinite',
      },
    },
  },
  plugins: [],
}
