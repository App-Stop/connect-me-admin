/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand colours, copied from the landing page.
        accent: '#f03d3d',
        ink: '#0a0505',
        maroon: '#3c0c0c',
        card: '#1c1a1a',
        pass: '#1a0c0c',
        snow: '#f9f4f4',
        mist: '#e0dada',
        muted: '#c4bdbd',
        // Admin surfaces.
        panel: '#130d0d',
        raised: '#1a1313',
        line: 'rgba(255,255,255,0.08)',
        good: '#3ddc97',
        warn: '#e7a200',
        info: '#6aa7ff',
        hookup: '#c800ff',
      },
      fontFamily: {
        sans: ['"SF Pro Display"', '"SF Pro"', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'brand-b': 'linear-gradient(180deg, #fa4747 0%, #b3282a 100%)',
        'brand-diag': 'linear-gradient(135deg, #fa4747 0%, #b3282a 100%)',
        'brand-l': 'linear-gradient(270deg, #fa4747 0%, #b3282a 100%)',
      },
      boxShadow: {
        glow: '0 10px 30px rgba(240, 61, 61, 0.35)',
      },
    },
  },
  plugins: [],
}
