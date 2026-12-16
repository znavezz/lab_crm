/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Lab CRM Color Palette
        primary: {
          DEFAULT: '#5D90D4',
          light: '#7BA6E0',
          dark: '#4A7BC0',
        },
        success: {
          DEFAULT: '#86D66F',
          light: '#9EE089',
          dark: '#6BC455',
        },
        warning: {
          DEFAULT: '#DEAD71',
          light: '#E6BD8A',
          dark: '#D49D58',
        },
        danger: {
          DEFAULT: '#D65C5C',
          light: '#E07777',
          dark: '#C44141',
        },
        background: {
          DEFAULT: '#F2F2F2',
          dark: '#1a1a1a',
        },
        card: {
          DEFAULT: '#FFFFFF',
          dark: '#2a2a2a',
        },
        text: {
          DEFAULT: '#1a1a1a',
          muted: '#6b7280',
          light: '#FFFFFF',
        },
        // Status-specific colors
        'status-in-lab': '#86D66F',
        'status-wfh': '#DEAD71',
        'status-out': '#D65C5C',
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
};

