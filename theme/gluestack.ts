// Design tokens from tokens.css — Botanical Field Journal × Civic Dashboard
// Used as reference for style props and custom components.
// GluestackUIProvider v1 does not require a config prop — these tokens
// are applied via NativeWind className or inline style props.

export const colors = {
  forest:  '#162416',
  green:   '#2d5a2d',
  leaf:    '#5b8c3a',
  lime:    '#9cc040',
  cream:   '#f4ede0',
  paper:   '#e9dece',
  bark:    '#8b6e4e',
  ink:     '#1a2a1a',
  muted:   '#6a7c6a',
  subtle:  '#9aaa9a',
  border:  '#c8bca8',
  surface: '#faf7f2',
  // Status
  pending:   '#c97d2a',
  validated: '#4a8b30',
  rejected:  '#b53025',
  resolved:  '#3a7a9c',
  // Status backgrounds
  pendingBg:   '#fef3e2',
  validatedBg: '#eef5e8',
  rejectedBg:  '#fbeae9',
  resolvedBg:  '#e8f3f8',
} as const;

export const fonts = {
  display:         'Cormorant_400Regular',
  displayMedium:   'Cormorant_500Medium',
  displaySemibold: 'Cormorant_600SemiBold',
  displayBold:     'Cormorant_700Bold',
  displayItalic:   'Cormorant_400Regular_Italic',
  displaySemiboldItalic: 'Cormorant_600SemiBold_Italic',
  body:         'DMSans_400Regular',
  bodyLight:    'DMSans_300Light',
  bodyMedium:   'DMSans_500Medium',
  bodySemibold: 'DMSans_600SemiBold',
  mono:     'SpaceMono_400Regular',
  monoBold: 'SpaceMono_700Bold',
} as const;
