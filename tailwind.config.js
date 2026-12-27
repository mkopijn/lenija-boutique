/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: '#4B2032',
          dark: '#25121D',
          secondary: '#612D43',
          muted: '#805166',
          deep: '#1A0B13',
          surface: '#361523',
          light: '#5C283E',
        },
        plum: {
          DEFAULT: '#25121D',
          card: '#2D1422',
          hover: '#3A1B2D',
          border: 'rgba(232, 189, 121, 0.25)',
        },
        gold: {
          champagne: '#E8BD79',
          DEFAULT: '#E8BD79',
          light: '#F2D7A4',
          warm: '#D4A35B',
          dark: '#B3853E',
          shimmer: '#FFDF9E',
          subtle: 'rgba(232, 189, 121, 0.15)',
        },
        ivory: {
          DEFAULT: '#F8F1E8',
          warm: '#FAF5EF',
          cream: '#F2E8DC',
          dark: '#E2D3C1',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', '"Cormorant Garamond"', 'serif'],
        sans: ['"Montserrat"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 25px rgba(232, 189, 121, 0.22)',
        'gold-subtle': '0 4px 20px rgba(232, 189, 121, 0.12)',
        'luxury-card': '0 10px 30px rgba(10, 4, 8, 0.45)',
        'elevated': '0 20px 40px rgba(15, 6, 12, 0.6)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'luxury-vignette': 'radial-gradient(circle at center, #4B2032 0%, #25121D 70%, #150910 100%)',
        'gold-gradient': 'linear-gradient(135deg, #F2D7A4 0%, #E8BD79 50%, #B3853E 100%)',
        'gold-border-gradient': 'linear-gradient(90deg, rgba(232,189,121,0) 0%, rgba(232,189,121,0.8) 50%, rgba(232,189,121,0) 100%)',
      },
      letterSpacing: {
        'luxury': '0.22em',
        'widest-plus': '0.3em',
      }
    },
  },
  plugins: [],
}
