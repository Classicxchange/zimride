/** @type {import('tailwindcss').Config} */
import plugin from 'tailwindcss/plugin'

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#070b14',
        lime: { DEFAULT: '#c6ff3d', soft: '#e4ff9c' },
        steel: '#9fb2cf',
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [
    // Layout variants keyed to the game stage's own size (set on the stage as data-stage),
    // so the UI still fits when the stage is drawn rotated on an upright phone.
    plugin(({ addVariant }) => {
      addVariant('st-sm', '[data-stage~="sm"] &')
      addVariant('st-md', '[data-stage~="md"] &')
      addVariant('st-lg', '[data-stage~="lg"] &')
      addVariant('st-nlg', '[data-stage]:not([data-stage~="lg"]) &')
      addVariant('short', '[data-stage~="short"] &')
      addVariant('tall', '[data-stage~="tall"] &')
    }),
  ],
}
