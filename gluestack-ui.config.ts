import { createConfig } from '@gluestack-style/react';

// Brand token palette — aligned with tailwind.config.js
// These tokens extend the default Gluestack theme for any Gluestack UI components.
// Styling in screens uses NativeWind className props (see tailwind.config.js).
export const config = createConfig({
  aliases: {
    bg: 'backgroundColor',
    rounded: 'borderRadius',
    p: 'padding',
    px: 'paddingHorizontal',
    py: 'paddingVertical',
    m: 'margin',
    mx: 'marginHorizontal',
    my: 'marginVertical',
  } as const,
  tokens: {
    colors: {
      // Brand greens
      forest:  '#162416',
      green:   '#2d5a2d',
      leaf:    '#5b8c3a',
      lime:    '#9cc040',
      // Text scale
      textPrimary:   '#262626',
      textSecondary: '#8e8e8e',
      textTertiary:  '#c7c7c7',
      mutedGreen:    '#6a7c6a',
      // Surfaces
      surface:     '#fafafa',
      surfaceCard: '#f5f5f5',
      // Borders
      separator:   '#f0f0f0',
      borderInput: '#efefef',
      borderLight: '#e8e8e8',
      // Avatar
      avatarBg:    '#eaf2e5',
      avatarGreen: '#f0f7ea',
      // Status
      pending:   '#e67e22',
      validated: '#5b8c3a',
      rejected:  '#c0392b',
      resolved:  '#2d6a9f',
      // Status backgrounds
      pendingBg:   '#fff8f0',
      validatedBg: '#eaf2e5',
      rejectedBg:  '#fef0f0',
      resolvedBg:  '#e8f3f8',
      // Error
      error:       '#dc2626',
      errorBg:     '#fff5f5',
      // White / Black
      white: '#ffffff',
      black: '#000000',
    },
    space: {
      '1': 4,   '2': 8,   '3': 12,  '4': 16,
      '5': 20,  '6': 24,  '8': 32,  '10': 40,
      '12': 48, '16': 64,
    },
    radii: {
      xs: 2, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 24, full: 9999,
    },
    fontSizes: {
      xs: 11, sm: 13, md: 15, lg: 17, xl: 19, '2xl': 22, '3xl': 28,
    },
    fonts: {
      body:         'DMSans_400Regular',
      bodyMedium:   'DMSans_500Medium',
      bodySemibold: 'DMSans_600SemiBold',
      display:      'Cormorant_700Bold',
      mono:         'SpaceMono_400Regular',
    },
    lineHeights: {},
    letterSpacings: {},
    fontWeights: {},
    borderWidths: { thin: 1, medium: 1.5, thick: 2 },
  },
  globalStyle: {
    variants: {},
  },
} as const);

export type AppConfig = typeof config;
