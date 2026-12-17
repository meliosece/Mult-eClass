import { ThemeId } from '../types/app';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  isLight?: boolean;
  preview: [string, string, string];
  vars: Record<string, string>;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'purple-red',
    name: 'Neon Crimson',
    tagline: 'Purple & Crimson Cyberpunk (Default)',
    preview: ['#08070f', '#ff2a5f', '#a855f7'],
    vars: {
      '--bg': '#07060d',
      '--surface': '#120d1c',
      '--surface-2': '#1c132b',
      '--border': '#391d4a',
      '--primary': '#ff2a5f',
      '--secondary': '#a855f7',
      '--accent': '#f43f5e',
      '--text': '#f7f3ff',
      '--muted': '#a195b8',
      '--danger': '#ff3b5c',
      '--success': '#22d3a6',
      '--glow': 'rgba(255, 42, 95, 0.35)',
      '--glow-soft': 'rgba(168, 85, 247, 0.14)',
    },
  },
  {
    id: 'orange-red',
    name: 'Solar Overdrive',
    tagline: 'Blazing Orange & Crimson Neon',
    preview: ['#0b0706', '#ff6b1a', '#ef233c'],
    vars: {
      '--bg': '#0a0605',
      '--surface': '#170f0c',
      '--surface-2': '#241612',
      '--border': '#4a2319',
      '--primary': '#ff6b1a',
      '--secondary': '#ef233c',
      '--accent': '#ffb703',
      '--text': '#fff7f2',
      '--muted': '#b89b8e',
      '--danger': '#ff2e4c',
      '--success': '#38d39f',
      '--glow': 'rgba(255, 107, 26, 0.36)',
      '--glow-soft': 'rgba(239, 35, 60, 0.15)',
    },
  },
  {
    id: 'purple-blue',
    name: 'Synthwave Pulse',
    tagline: 'Electric Purple & Cyber Blue',
    preview: ['#060814', '#9d4edd', '#00bbf9'],
    vars: {
      '--bg': '#060814',
      '--surface': '#0e1226',
      '--surface-2': '#161c3a',
      '--border': '#2b3266',
      '--primary': '#9d4edd',
      '--secondary': '#00bbf9',
      '--accent': '#4cc9f0',
      '--text': '#f0f5ff',
      '--muted': '#8f9ec4',
      '--danger': '#ff4d6d',
      '--success': '#06d6a0',
      '--glow': 'rgba(0, 187, 249, 0.32)',
      '--glow-soft': 'rgba(157, 78, 221, 0.16)',
    },
  },
  {
    id: 'emerald-matrix',
    name: 'Acid Matrix',
    tagline: 'Terminal Green & Cyber Teal',
    preview: ['#050c09', '#00f59b', '#00d9c0'],
    vars: {
      '--bg': '#040b08',
      '--surface': '#0a1812',
      '--surface-2': '#11261d',
      '--border': '#1d4736',
      '--primary': '#00f59b',
      '--secondary': '#00d9c0',
      '--accent': '#80ed99',
      '--text': '#ecfff6',
      '--muted': '#84b39e',
      '--danger': '#ff4d6d',
      '--success': '#00f59b',
      '--glow': 'rgba(0, 245, 155, 0.32)',
      '--glow-soft': 'rgba(0, 217, 192, 0.14)',
    },
  },
  {
    id: 'gold-obsidian',
    name: 'Arcane Gold',
    tagline: 'Obsidian Black, Gold & Ruby',
    preview: ['#0a0906', '#fbbf24', '#e11d48'],
    vars: {
      '--bg': '#090805',
      '--surface': '#15120c',
      '--surface-2': '#211c12',
      '--border': '#42361e',
      '--primary': '#fbbf24',
      '--secondary': '#e11d48',
      '--accent': '#f59e0b',
      '--text': '#fffbf0',
      '--muted': '#b3a689',
      '--danger': '#f43f5e',
      '--success': '#34d399',
      '--glow': 'rgba(251, 191, 36, 0.32)',
      '--glow-soft': 'rgba(225, 29, 72, 0.14)',
    },
  },
  {
    id: 'arctic-cyan',
    name: 'Ghost Chrome',
    tagline: 'Minimalist Ice Cyan & Titanium',
    preview: ['#070b10', '#22d3ee', '#94a3b8'],
    vars: {
      '--bg': '#070b10',
      '--surface': '#0f1620',
      '--surface-2': '#172230',
      '--border': '#28394f',
      '--primary': '#22d3ee',
      '--secondary': '#818cf8',
      '--accent': '#38bdf8',
      '--text': '#f1f7ff',
      '--muted': '#8ea3ba',
      '--danger': '#fb7185',
      '--success': '#34d399',
      '--glow': 'rgba(34, 211, 238, 0.3)',
      '--glow-soft': 'rgba(129, 140, 248, 0.14)',
    },
  },
  {
    id: 'daylight-clean',
    name: 'Daylight Minimal',
    tagline: 'High-Contrast Light for Teaching',
    isLight: true,
    preview: ['#f3f5fa', '#7c3aed', '#e11d48'],
    vars: {
      '--bg': '#f2f4f9',
      '--surface': '#ffffff',
      '--surface-2': '#e7ebf4',
      '--border': '#cfd7e6',
      '--primary': '#7c3aed',
      '--secondary': '#e11d48',
      '--accent': '#2563eb',
      '--text': '#0f172a',
      '--muted': '#475569',
      '--danger': '#dc2626',
      '--success': '#059669',
      '--glow': 'rgba(124, 58, 237, 0.2)',
      '--glow-soft': 'rgba(225, 29, 72, 0.08)',
    },
  },
];

export function applyTheme(themeId: ThemeId): void {
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.vars)) {
    root.style.setProperty(k, v);
  }
  root.setAttribute('data-theme', theme.id);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.vars['--bg']);
  }
}
