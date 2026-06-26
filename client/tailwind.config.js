export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'primary': {
          50: '#f8f4ff',
          100: '#f0e5ff',
          200: '#e1ccff',
          300: '#c2a3ff',
          400: '#a66fff',
          500: '#8b4bff',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5521b5',
          900: '#431a91',
        },
        'dark-bg': '#0f172a',
        'dark-card': '#1e293b',
        'dark-border': '#334155',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-in-up': 'slideInUp 0.5s ease-out',
        'slide-in-left': 'slideInLeft 0.5s ease-out',
        'bounce-soft': 'bounceSoft 2s infinite',
        'glow': 'glow 2s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(139, 75, 255, 0.2)' },
          '50%': { boxShadow: '0 0 20px rgba(139, 75, 255, 0.4)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #8b4bff 0%, #7c3aed 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(139, 75, 255, 0.1) 0%, rgba(124, 58, 237, 0.1) 100%)',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(139, 75, 255, 0.3)',
        'sm-glow': '0 0 10px rgba(139, 75, 255, 0.2)',
      },
    },
  },
  plugins: [],
};
