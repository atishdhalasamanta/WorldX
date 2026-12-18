/**
 * TuneX Design System Tokens
 * Shared design tokens for consistent, premium, futuristic admin UI
 */

/**
 * TuneX Design System Tokens (Phase 2 Futuristic Design System)
 * Centralized design tokens for consistent, premium, futuristic TuneX music platform UI
 */

export const designTokens = {
  colors: {
    // Phase 2 Theme Backgrounds
    background: {
      primary: '#080B16',
      secondary: '#0D1224',
      card: '#111A32',
      elevated: '#17213B',
      panel: '#111A32',
    },
    
    // Accents
    accent: {
      primary: '#6366F1',
      secondary: '#06B6D4',
      purple: '#8B5CF6',
      cyan: '#06B6D4',
      indigo: '#6366F1',
      violet: '#8B5CF6',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
    },
    
    // Futuristic Semantic Text Tokens
    text: {
      primary: '#F8FAFC',   // main text
      heading: '#F8FAFC',   // clean white heading
      secondary: '#B8C4D9', // secondary text
      tertiary: '#8291AA',  // muted text
      muted: '#8291AA',     // muted text
      link: '#06B6D4',      // cyber cyan
      hover: '#8B5CF6',     // vivid purple
      active: '#6366F1',    // electric indigo
      metadata: '#8291AA',  // muted text
      success: '#22C55E',   // success green
      warning: '#F59E0B',   // warning amber
      error: '#EF4444',     // error red
      disabled: '#8291AA',  // muted text
      inverse: '#080B16',
    },
    
    // Borders
    border: {
      primary: '#263451',
      secondary: '#6366F1',
      accent: '#06B6D4',
    },
  },
  
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem',
    '3xl': '4rem',
  },
  
  borderRadius: {
    sm: '0.375rem',
    md: '0.5rem',
    lg: '0.75rem',
    xl: '1rem',
    '2xl': '1.5rem',
    full: '9999px',
  },
  
  typography: {
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },
  
  shadows: {
    glow: {
      cyan: '0 0 30px rgba(6, 212, 223, 0.3)',
      violet: '0 0 30px rgba(167, 139, 250, 0.3)',
      fuchsia: '0 0 30px rgba(217, 70, 239, 0.3)',
    },
    panel: '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
  },
  
  transitions: {
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
  },
  
  animations: {
    pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
    spin: 'spin 1s linear infinite',
  },
} as const;

export type DesignTokens = typeof designTokens;
