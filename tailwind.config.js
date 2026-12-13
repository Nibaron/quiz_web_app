export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand color scale (500 / DEFAULT is the original primary)
        primary: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#8B5CF6',
          500: '#28194b',
          600: '#21143F',
          700: '#1A1033',
          DEFAULT: '#28194b',
          dark: '#1A1033',
          light: '#3D2A6B',
        },
        // Accent used for highlights and secondary actions
        secondary: {
          DEFAULT: '#7C3AED',
          dark: '#6D28D9',
        },
        background: '#F5F3FF',
        surface: '#FFFFFF',
        foreground: '#1F1A2E',
        muted: '#6B6680',
        success: {
          DEFAULT: '#16A34A',
          light: '#DCFCE7',
        },
        danger: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2',
        },
        // Legacy alias used in a few components
        'buzzr-purple': '#7C3AED',
      },
      fontFamily: {
        body: ['Jaldi', 'Hind Siliguri', 'sans-serif'],
        display: ['Jaro', 'Hind Siliguri', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(40, 25, 75, 0.06), 0 4px 16px rgba(40, 25, 75, 0.06)',
        'card-hover': '0 4px 8px rgba(40, 25, 75, 0.08), 0 12px 32px rgba(40, 25, 75, 0.12)',
      },
    },
  },
  // Use Tailwind v3 native aspect-ratio utilities (aspect-video, aspect-square)
  plugins: [],
};
