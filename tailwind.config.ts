import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1E2C52',
        ivory: '#F8F6F2',
        sand: '#C9B28A',
        stone: '#D9D7D2',
        slate: '#8B99AE',
        brick: '#B5484B',
        sage: '#5B7A5E',
        cream: '#EFEBE3',
        // Website design system tokens
        paper: '#EFE6DA',
        surface: '#FFFFFF',
        ink: '#0B0909',
        muted: '#5F5A55',
        line: '#DCD0C1',
        taupe: '#B8A897',
        oxblood: '#4E1B23',
        mahogany: '#2E0F10',
        onyx: '#0B0909',
        accent: { DEFAULT: '#0B0909', dark: '#2E0F10', soft: '#E4D9CC' },
      },
      fontFamily: {
        sans: ['var(--font-sans, var(--font-avenir))', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif, var(--font-canela))', 'Georgia', 'serif'],
        display: ['var(--font-display, var(--font-sans, var(--font-avenir)))', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '2200px' },
    },
  },
  plugins: [],
};
export default config;
