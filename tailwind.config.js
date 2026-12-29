module.exports = {
  content: ['./*.html', './js/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          table: '#8b5cf6', // vibrant purple
          square: '#0ea5e9', // sky blue
          cube: '#06b6d4', // cyan/teal
          fraction: '#10b981', // emerald
          reading: '#f59e0b', // amber
          hons: '#f43f5e', // rose
          pw: '#6366f1', // indigo
          chant: '#d946ef', // fuchsia
        },
      },
    },
  },
};
