// Lab CRM Color Palette
// Matches the web app's design system

export const Colors = {
  // Primary colors
  primary: {
    DEFAULT: '#5D90D4',
    light: '#7BA6E0',
    dark: '#4A7BC0',
  },

  // Status colors for presence
  status: {
    inLab: '#86D66F',      // Green - In the lab
    wfh: '#DEAD71',        // Amber - Working from home
    out: '#D65C5C',        // Coral - Out/Away
  },

  // Semantic colors
  success: '#86D66F',
  warning: '#DEAD71',
  danger: '#D65C5C',

  // Background colors
  background: {
    light: '#F2F2F2',
    dark: '#1a1a1a',
  },

  // Card colors
  card: {
    light: '#FFFFFF',
    dark: '#2a2a2a',
  },

  // Text colors
  text: {
    primary: '#1a1a1a',
    secondary: '#6b7280',
    muted: '#9ca3af',
    light: '#FFFFFF',
  },

  // Border colors
  border: {
    light: '#e5e7eb',
    dark: '#374151',
  },
} as const;

// Presence status configuration
export const PresenceStatusConfig = {
  IN_LAB: {
    label: 'In Lab',
    shortLabel: 'Lab',
    color: Colors.status.inLab,
    icon: 'Building2',
    description: 'Currently in the lab',
  },
  WORKING_FROM_HOME: {
    label: 'Working from Home',
    shortLabel: 'Home',
    color: Colors.status.wfh,
    icon: 'Home',
    description: 'Working remotely today',
  },
  OUT: {
    label: 'Out',
    shortLabel: 'Out',
    color: Colors.status.out,
    icon: 'DoorOpen',
    description: 'Not working today',
  },
} as const;

export type PresenceStatus = keyof typeof PresenceStatusConfig;

