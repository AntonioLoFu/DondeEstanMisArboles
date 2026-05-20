/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // ── Brand palette ──
      colors: {
        // Brand greens
        forest:  '#162416',
        green:   '#2d5a2d',
        leaf:    '#5b8c3a',
        lime:    '#9cc040',

        // Text scale (Instagram-style)
        'text-primary':   '#262626',
        'text-secondary': '#8e8e8e',
        'text-tertiary':  '#c7c7c7',
        'text-dark':      '#3d3d3d',
        'muted-green':    '#6a7c6a',

        // Surfaces
        surface:        '#fafafa',
        'surface-card': '#f5f5f5',

        // Borders / separators
        separator:       '#f0f0f0',
        'border-input':  '#efefef',
        'border-light':  '#e8e8e8',

        // Avatar & tints
        'avatar-bg':    '#eaf2e5',
        'avatar-green': '#f0f7ea',

        // Status colors
        pending:   '#e67e22',
        validated: '#5b8c3a',
        rejected:  '#c0392b',
        resolved:  '#2d6a9f',
        amber:     '#f59e0b',

        // Status backgrounds & borders
        'pending-bg':          '#fff8f0',
        'pending-border':      '#fde8c8',
        'validated-bg':        '#eaf2e5',
        'validated-border':    '#c8e6b0',
        'rejected-bg':         '#fef0f0',
        'rejected-border':     '#f5c0ba',
        'resolved-bg':         '#e8f3f8',
        'resolved-border':     '#b8d8f0',

        // Error
        error:          '#dc2626',
        'error-bg':     '#fff5f5',
        'error-border': '#fecaca',

        // Warm brown (notice text)
        bark: '#7a4f10',

        // Danger UI
        'danger-bg': '#fef8f8',
      },

      // ── Typography ──
      fontFamily: {
        // Display / serif — Cormorant
        'display':                ['Cormorant_400Regular'],
        'display-medium':         ['Cormorant_500Medium'],
        'display-semibold':       ['Cormorant_600SemiBold'],
        'display-bold':           ['Cormorant_700Bold'],
        'display-italic':         ['Cormorant_400Regular_Italic'],
        'display-semibold-italic':['Cormorant_600SemiBold_Italic'],
        // Body / sans — DM Sans
        'body':          ['DMSans_400Regular'],
        'body-light':    ['DMSans_300Light'],
        'body-medium':   ['DMSans_500Medium'],
        'body-semibold': ['DMSans_600SemiBold'],
        // Mono — Space Mono
        'mono':      ['SpaceMono_400Regular'],
        'mono-bold': ['SpaceMono_700Bold'],
      },

      // ── Type scale ──
      fontSize: {
        'xs':   ['11px', { lineHeight: '16px' }],
        'sm':   ['13px', { lineHeight: '18px' }],
        'base': ['15px', { lineHeight: '22px' }],
        'lg':   ['17px', { lineHeight: '24px' }],
        'xl':   ['19px', { lineHeight: '26px' }],
        '2xl':  ['22px', { lineHeight: '30px' }],
        '3xl':  ['28px', { lineHeight: '36px' }],
        '4xl':  ['36px', { lineHeight: '44px' }],
        '5xl':  ['48px', { lineHeight: '56px' }],
      },

      // ── Spacing (4px base) ──
      spacing: {
        '1':  '4px',
        '2':  '8px',
        '3':  '12px',
        '4':  '16px',
        '5':  '20px',
        '6':  '24px',
        '8':  '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
      },

      // ── Border radius ──
      borderRadius: {
        'xs':   '2px',
        'sm':   '4px',
        'md':   '8px',
        'lg':   '12px',
        'xl':   '16px',
        '2xl':  '24px',
        'full': '9999px',
      },
    },
  },
  plugins: [],
};
