import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1E2C52',
        ivory: '#F8F6F2',
        sand: '#D8C6A6',
        stone: '#D9D7D2',
        slate: '#8B99AE',
        brick: '#B5484B',
        sage: '#5B7A5E',
        cream: '#EFEBE3',
      },
      fontFamily: {
        serif: ['var(--font-lora)'],
        sans: ['var(--font-jost)'],
      },
    },
  },
  plugins: [],
};
export default config;
