import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#1E3A5F',
          blue: '#2E7DD1',
          'blue-hover': '#1E6BBF',
          'blue-light': '#EFF6FF',
          'blue-border': '#BFDBFE',
        },
        surface: {
          bg: '#F0F2F5',
          card: '#FFFFFF',
          muted: '#F9FAFB',
          subtle: '#F3F4F6',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'Noto Sans KR',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
