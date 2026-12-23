const c = (name) => `rgb(var(--rgb-${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 900: c('ink-900'), 600: c('ink-600') },
        line: c('line'),
        paper: { 50: c('paper-50') },
        cream: { 100: c('cream-100'), 200: c('cream-200'), 300: c('cream-300') },
        mint: {
          50: c('mint-50'),
          100: c('mint-100'),
          200: c('mint-200'),
          300: c('mint-300'),
          700: c('mint-700'),
        },
        coral: { 100: c('coral-100'), 300: c('coral-300'), 500: c('coral-500'), 700: c('coral-700') },
        sky: { 100: c('sky-100'), 300: c('sky-300'), 400: c('sky-400'), 700: c('sky-700') },
        butter: { 100: c('butter-100'), 300: c('butter-300'), 700: c('butter-700') },
        peach: { 100: c('peach-100'), 300: c('peach-300'), 700: c('peach-700') },
        lime: { 100: c('lime-100'), 300: c('lime-300'), 700: c('lime-700') },
        lilac: { 100: c('lilac-100'), 300: c('lilac-300'), 700: c('lilac-700') },
        sub: {
          english: c('sub-english'),
          maths: c('sub-maths'),
          physics: c('sub-physics'),
          chem: c('sub-chem'),
          bio: c('sub-bio'),
          econ: c('sub-econ'),
          gov: c('sub-gov'),
          lit: c('sub-lit'),
        },
        /* legacy aliases — old screens resolve to the shared tokens */
        forest: { 900: c('ink-900'), 800: c('ink-900'), 600: c('ink-600') },
        leaf: { 400: c('mint-300'), 500: c('mint-700') },
        blossom: { 50: c('paper-50'), 100: c('coral-300'), 300: c('coral-300'), 500: c('coral-500') },
        berry: { 100: c('coral-300'), 500: c('coral-700') },
        aqua: { 300: c('mint-300') },
        lavender: { 300: c('lilac-300') },
        sand: { 300: c('butter-300') },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        body: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        script: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['36px', { lineHeight: '40px', letterSpacing: '-0.02em', fontWeight: '800' }],
        h1: ['28px', { lineHeight: '34px', letterSpacing: '-0.01em', fontWeight: '800' }],
        h2: ['20px', { lineHeight: '26px', fontWeight: '700' }],
        h3: ['16px', { lineHeight: '22px', fontWeight: '700' }],
      },
      borderRadius: {
        'jf-sm': '12px',
        'jf-md': '20px',
        'jf-lg': '28px',
        'jf-xl': '36px',
      },
      boxShadow: {
        lip: '0 3px 0 rgb(var(--rgb-line))',
        sticker: '3px 3px 0 rgb(var(--rgb-line))',
        soft: '0 1px 2px rgb(var(--rgb-shadow) / .04), 0 8px 24px rgb(var(--rgb-shadow) / .07)',
      },
      transitionTimingFunction: {
        jf: 'cubic-bezier(.2,.8,.2,1)',
      },
    },
  },
  plugins: [],
}
