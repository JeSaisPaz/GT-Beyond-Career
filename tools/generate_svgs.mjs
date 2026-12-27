#!/usr/bin/env node
// Generates the unified GT-Beyond retraced vector SVG icon suite (20 icons, viewBox 80x68).
// Uses brushed chrome bezels, deep obsidian dials, specular glass arcs, and clean geometric
// emblems with zero <text> nodes so gtmod's resvg rasterizer renders crisp HD PNGs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'pictures');
mkdirSync(outDir, { recursive: true });

function badge({ id, accentTop, accentMid, accentBot, glow, emblem }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 68">
<defs>
  <linearGradient id="c_${id}" x1="12" y1="4" x2="68" y2="62" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#f4f6f8"/>
    <stop offset="0.22" stop-color="#b5bdc5"/>
    <stop offset="0.46" stop-color="#e3e7eb"/>
    <stop offset="0.72" stop-color="#7c858e"/>
    <stop offset="1" stop-color="#485058"/>
  </linearGradient>
  <linearGradient id="i_${id}" x1="18" y1="8" x2="62" y2="58" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#525a63"/>
    <stop offset="0.5" stop-color="#cfd5db"/>
    <stop offset="1" stop-color="#eef1f4"/>
  </linearGradient>
  <radialGradient id="d_${id}" cx="40" cy="22" r="32" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#3c444e"/>
    <stop offset="0.58" stop-color="#171b21"/>
    <stop offset="1" stop-color="#090b0e"/>
  </radialGradient>
  <linearGradient id="a_${id}" x1="22" y1="14" x2="58" y2="54" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${accentTop}"/>
    <stop offset="0.48" stop-color="${accentMid}"/>
    <stop offset="1" stop-color="${accentBot}"/>
  </linearGradient>
  <radialGradient id="g_${id}" cx="40" cy="34" r="24" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${glow}" stop-opacity="0.34"/>
    <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="b_${id}" x1="0" y1="53" x2="0" y2="64" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#8b949d"/>
    <stop offset="0.42" stop-color="#e1e5e9"/>
    <stop offset="1" stop-color="#4e565e"/>
  </linearGradient>
</defs>
<ellipse cx="40" cy="63" rx="27" ry="3.5" fill="#000" fill-opacity="0.46"/>
<path d="M21 63C21 59.8 25 58.6 29 57.2L31 52H49L51 57.2C55 58.6 59 59.8 59 63Z" fill="url(#b_${id})" stroke="#20252b" stroke-width="0.9"/>
<rect x="10.5" y="4.5" width="59" height="53" rx="14" fill="url(#c_${id})" stroke="#20252b" stroke-width="1"/>
<rect x="14.5" y="8.5" width="51" height="45" rx="10.5" fill="url(#i_${id})"/>
<rect x="16" y="10" width="48" height="42" rx="9.2" fill="url(#d_${id})" stroke="#0b0d11" stroke-width="0.7"/>
<rect x="16" y="10" width="48" height="42" rx="9.2" fill="url(#g_${id})"/>
${emblem}
<path d="M18.5 23C22 14.5 31 11.5 40 11.5C49 11.5 57.5 14.2 61.5 22C52 17.4 29 17.6 18.5 23Z" fill="#fff" fill-opacity="0.16"/>
<path d="M16 14C19.5 8 27 6.2 38 6.2" fill="none" stroke="#fff" stroke-opacity="0.82" stroke-width="1.1" stroke-linecap="round"/>
</svg>\n`;
}

const icons = [
  {
    id: 'tile_career',
    accentTop: '#ff9078', accentMid: '#e1251b', accentBot: '#7a0905', glow: '#ff3b28',
    emblem: `
      <path d="M22 44L30 20H37L29 44Z" fill="#ffffff" fill-opacity="0.14"/>
      <path d="M43 44L51 20H58L50 44Z" fill="#ffffff" fill-opacity="0.14"/>
      <path d="M28 18H52V28C52 35.5 46.8 40.5 40 42.2C33.2 40.5 28 35.5 28 28Z" fill="url(#a_tile_career)" stroke="#ffd6cc" stroke-width="0.9"/>
      <path d="M28 21H22.5C22.5 27.5 24.8 31.5 29 32.5" fill="none" stroke="#f0f3f6" stroke-width="2" stroke-linecap="round"/>
      <path d="M52 21H57.5C57.5 27.5 55.2 31.5 51 32.5" fill="none" stroke="#f0f3f6" stroke-width="2" stroke-linecap="round"/>
      <rect x="37" y="41.5" width="6" height="4.5" fill="#d8dee4"/>
      <rect x="31" y="45.5" width="18" height="3.2" rx="1.4" fill="#eef2f6"/>
      <polygon points="40,22 42.1,26.4 47,27 43.4,30.4 44.3,35.2 40,32.8 35.7,35.2 36.6,30.4 33,27 37.9,26.4" fill="#fff5d6"/>
    `,
  },
  {
    id: 'tile_used',
    accentTop: '#ffe38a', accentMid: '#f09b1a', accentBot: '#8f4704', glow: '#ffaa22',
    emblem: `
      <path d="M23 36L28 24H52L57 36H23Z" fill="url(#a_tile_used)" stroke="#fff0b8" stroke-width="0.9" stroke-linejoin="round"/>
      <path d="M29 27H51L53.5 33H26.5Z" fill="#181c22"/>
      <rect x="21" y="35" width="38" height="8" rx="3" fill="url(#a_tile_used)" stroke="#3a1c02" stroke-width="0.8"/>
      <circle cx="28" cy="43" r="4.5" fill="#dfe4e9" stroke="#181c22" stroke-width="1.6"/>
      <circle cx="52" cy="43" r="4.5" fill="#dfe4e9" stroke="#181c22" stroke-width="1.6"/>
      <circle cx="25.5" cy="38.5" r="1.7" fill="#fff9d9"/>
      <circle cx="54.5" cy="38.5" r="1.7" fill="#fff9d9"/>
      <path d="M47 16L58 16L58 24L51 24L47 20Z" fill="#ffdf70" stroke="#4a2600" stroke-width="0.7"/>
      <circle cx="54.5" cy="19.5" r="1.4" fill="#4a2600"/>
    `,
  },
  {
    id: 'tile_tuning',
    accentTop: '#93ecff', accentMid: '#18a4e0', accentBot: '#094a7a', glow: '#20bfff',
    emblem: `
      <circle cx="41" cy="31" r="13.5" fill="url(#a_tile_tuning)" stroke="#d9f7ff" stroke-width="1"/>
      <circle cx="41" cy="31" r="7.5" fill="#141920" stroke="#7fd8f5" stroke-width="0.9"/>
      <path d="M41 24.5L43 30L47.5 31L42.5 33L41 37.5L39 32L34.5 31L39.5 29Z" fill="#eef4f8"/>
      <rect x="22" y="37" width="16" height="6.5" rx="2.5" fill="url(#a_tile_tuning)" stroke="#d9f7ff" stroke-width="0.8"/>
      <circle cx="41" cy="31" r="2.2" fill="#ff4733"/>
      <path d="M24 19L32 27" stroke="#f0f4f8" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="23.5" cy="18.5" r="3" fill="none" stroke="#f0f4f8" stroke-width="1.8"/>
    `,
  },
  {
    id: 'tile_profile',
    accentTop: '#ffdf78', accentMid: '#d99b18', accentBot: '#6e4704', glow: '#f0b624',
    emblem: `
      <path d="M26 37C26 26.5 31.5 19.5 41 19.5C50 19.5 55 25.2 55 34.5V39.5H26Z" fill="#e8edf2" stroke="#222830" stroke-width="0.9"/>
      <path d="M36 27.5H54.2C54.5 30.8 54 33.8 52.8 35.5H36.5C34.2 35.5 33.2 33.6 33.2 31.5C33.2 29.2 34.4 27.5 36 27.5Z" fill="url(#a_tile_profile)" stroke="#3a2300" stroke-width="0.8"/>
      <path d="M24 41.5H56" stroke="url(#a_tile_profile)" stroke-width="3" stroke-linecap="round"/>
      <polygon points="28,23 29.2,25.4 31.8,25.8 29.9,27.6 30.4,30.2 28,28.9 25.6,30.2 26.1,27.6 24.2,25.8 26.8,25.4" fill="#ffe072"/>
    `,
  },
  {
    id: 'hall_beginner',
    accentTop: '#96f7b8', accentMid: '#24b85e', accentBot: '#0a5e2c', glow: '#2ce072',
    emblem: `
      <circle cx="40" cy="31" r="14.5" fill="url(#a_hall_beginner)" stroke="#d9ffe7" stroke-width="1"/>
      <rect x="30" y="23" width="6.5" height="6.5" fill="#fff"/>
      <rect x="36.5" y="23" width="6.5" height="6.5" fill="#121820"/>
      <rect x="43" y="23" width="6.5" height="6.5" fill="#fff"/>
      <rect x="30" y="29.5" width="6.5" height="6.5" fill="#121820"/>
      <rect x="36.5" y="29.5" width="6.5" height="6.5" fill="#fff"/>
      <rect x="43" y="29.5" width="6.5" height="6.5" fill="#121820"/>
      <rect x="30" y="36" width="6.5" height="4.5" fill="#fff"/>
      <rect x="36.5" y="36" width="6.5" height="4.5" fill="#121820"/>
      <rect x="43" y="36" width="6.5" height="4.5" fill="#fff"/>
    `,
  },
  {
    id: 'hall_amateur',
    accentTop: '#8fd2ff', accentMid: '#2277e0', accentBot: '#0a3375', glow: '#3399ff',
    emblem: `
      <path d="M40 16L54 22V33C54 41.2 47.6 46.4 40 49C32.4 46.4 26 41.2 26 33V22Z" fill="url(#a_hall_amateur)" stroke="#d8f0ff" stroke-width="1"/>
      <path d="M35 20V46M45 20V46" stroke="#fff" stroke-width="2.6" stroke-opacity="0.9"/>
      <polygon points="40,26 42,30 46.5,30.6 43.2,33.7 44,38 40,35.9 36,38 36.8,33.7 33.5,30.6 38,30" fill="#ffe37a"/>
    `,
  },
  {
    id: 'hall_pro',
    accentTop: '#ff9680', accentMid: '#d9221c', accentBot: '#6e0705', glow: '#ff3626',
    emblem: `
      <path d="M22 31L33 21H47L58 31L40 46Z" fill="url(#a_hall_pro)" stroke="#ffd8d0" stroke-width="1" stroke-linejoin="round"/>
      <path d="M27 31H53" stroke="#fff" stroke-width="2" stroke-opacity="0.85"/>
      <path d="M34 25L40 20L46 25L40 39Z" fill="#fff5d6"/>
    `,
  },
  {
    id: 'hall_extreme',
    accentTop: '#ffe88c', accentMid: '#e69f14', accentBot: '#733e02', glow: '#ffb81c',
    emblem: `
      <polygon points="40,15 57,43 40,37 23,43" fill="url(#a_hall_extreme)" stroke="#fff3c2" stroke-width="1" stroke-linejoin="round"/>
      <polygon points="40,21 48,37 40,34 32,37" fill="#171b21"/>
      <circle cx="40" cy="31" r="2.8" fill="#ff412b"/>
    `,
  },
  {
    id: 'hall_endurance',
    accentTop: '#c4a6ff', accentMid: '#6840d9', accentBot: '#271263', glow: '#8e6bff',
    emblem: `
      <circle cx="40" cy="31.5" r="14.5" fill="url(#a_hall_endurance)" stroke="#e5dbff" stroke-width="1"/>
      <circle cx="40" cy="31.5" r="11" fill="#121424"/>
      <path d="M44 23.5A8 8 0 1 0 46 38A6.2 6.2 0 1 1 44 23.5Z" fill="#ffe175"/>
      <path d="M40 31.5L47.5 27" stroke="#ff5538" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="40" cy="31.5" r="2" fill="#fff"/>
    `,
  },
  {
    id: 'hall_japan',
    accentTop: '#ff7070', accentMid: '#d91624', accentBot: '#73050d', glow: '#ff2436',
    emblem: `
      <rect x="22" y="19" width="36" height="24" rx="4" fill="#f2f5f8" stroke="#222830" stroke-width="1"/>
      <circle cx="40" cy="31" r="7.5" fill="url(#a_hall_japan)"/>
    `,
  },
  {
    id: 'hall_europe',
    accentTop: '#7cb5ff', accentMid: '#144dc4', accentBot: '#072266', glow: '#2970ff',
    emblem: `
      <rect x="22" y="19" width="36" height="24" rx="4" fill="url(#a_hall_europe)" stroke="#cfe2ff" stroke-width="0.9"/>
      <circle cx="40" cy="23.5" r="1.4" fill="#ffd942"/>
      <circle cx="45.3" cy="25.7" r="1.4" fill="#ffd942"/>
      <circle cx="47.5" cy="31" r="1.4" fill="#ffd942"/>
      <circle cx="45.3" cy="36.3" r="1.4" fill="#ffd942"/>
      <circle cx="40" cy="38.5" r="1.4" fill="#ffd942"/>
      <circle cx="34.7" cy="36.3" r="1.4" fill="#ffd942"/>
      <circle cx="32.5" cy="31" r="1.4" fill="#ffd942"/>
      <circle cx="34.7" cy="25.7" r="1.4" fill="#ffd942"/>
    `,
  },
  {
    id: 'hall_america',
    accentTop: '#ff7d75', accentMid: '#cf1f24', accentBot: '#69090d', glow: '#ff3838',
    emblem: `
      <rect x="22" y="19" width="36" height="24" rx="4" fill="#f3f5f8" stroke="#222830" stroke-width="0.9"/>
      <rect x="22" y="23" width="36" height="3.2" fill="url(#a_hall_america)"/>
      <rect x="22" y="29.4" width="36" height="3.2" fill="url(#a_hall_america)"/>
      <rect x="22" y="35.8" width="36" height="3.2" fill="url(#a_hall_america)"/>
      <rect x="22" y="19" width="16" height="13" rx="2" fill="#173e94"/>
      <circle cx="26.5" cy="23.5" r="1.3" fill="#fff"/>
      <circle cx="33.5" cy="23.5" r="1.3" fill="#fff"/>
      <circle cx="30" cy="27.5" r="1.3" fill="#fff"/>
    `,
  },
  {
    id: 'hall_rally',
    accentTop: '#ffd080', accentMid: '#d96e14', accentBot: '#6e3004', glow: '#ff8c24',
    emblem: `
      <polygon points="22,42 35,20 46,42" fill="url(#a_hall_rally)" stroke="#ffe5bd" stroke-width="0.9" stroke-linejoin="round"/>
      <polygon points="36,42 48,24 58,42" fill="#e69828" stroke="#ffe5bd" stroke-width="0.9" stroke-linejoin="round"/>
      <polygon points="35,20 39,28 35,26.5 31,28" fill="#ffffff"/>
      <polygon points="48,24 51,29.5 48,28.2 45,29.5" fill="#ffffff"/>
    `,
  },
  {
    id: 'hall_beyond',
    accentTop: '#a6f6ff', accentMid: '#18c2db', accentBot: '#094e6e', glow: '#26e6ff',
    emblem: `
      <polygon points="40,15 56,31 40,47 24,31" fill="url(#a_hall_beyond)" stroke="#e0fcff" stroke-width="1"/>
      <polygon points="40,21 50,31 40,41 30,31" fill="#121922"/>
      <path d="M35 31H45M40 26V36" stroke="#7ef6ff" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'hall_onemake',
    accentTop: '#e0e8f0', accentMid: '#8a98a8', accentBot: '#3a4450', glow: '#b0c4de',
    emblem: `
      <circle cx="40" cy="31" r="13.5" fill="none" stroke="url(#a_hall_onemake)" stroke-width="3.6"/>
      <circle cx="40" cy="31" r="4" fill="#e1251b" stroke="#fff" stroke-width="0.8"/>
      <path d="M27.5 29.5H36M44 29.5H52.5M40 35V44" stroke="#dde4ec" stroke-width="2.6" stroke-linecap="round"/>
    `,
  },
  {
    id: 'hall_special',
    accentTop: '#fff085', accentMid: '#f2b705', accentBot: '#8f5200', glow: '#ffd014',
    emblem: `
      <polygon points="43,15 28,33 39,33 36,47 52,29 41,29" fill="url(#a_hall_special)" stroke="#fff8cc" stroke-width="0.9" stroke-linejoin="round"/>
    `,
  },
  {
    id: 'hall_bounty',
    accentTop: '#ff8da1', accentMid: '#e02454', accentBot: '#6e0824', glow: '#ff3668',
    emblem: `
      <circle cx="40" cy="31" r="14" fill="none" stroke="url(#a_hall_bounty)" stroke-width="3"/>
      <circle cx="40" cy="31" r="8" fill="none" stroke="#ffffff" stroke-width="2.2"/>
      <circle cx="40" cy="31" r="3" fill="#ff3668"/>
      <path d="M40 15V21M40 41V47M24 31H30M50 31H56" stroke="#ffdbe4" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  {
    id: 'trophy_gold',
    accentTop: '#fff099', accentMid: '#ebae14', accentBot: '#7a4d02', glow: '#ffc824',
    emblem: `
      <path d="M29 18H51V28C51 35 46 39.8 40 41.2C34 39.8 29 35 29 28Z" fill="url(#a_trophy_gold)" stroke="#fff7cc" stroke-width="0.9"/>
      <rect x="37" y="40.8" width="6" height="4.5" fill="#ebae14"/>
      <rect x="31" y="45" width="18" height="3.2" rx="1.4" fill="#ffe680"/>
    `,
  },
  {
    id: 'icon_nos',
    accentTop: '#9ee8ff', accentMid: '#0f9de8', accentBot: '#063d7a', glow: '#29b6ff',
    emblem: `
      <rect x="33" y="21" width="14" height="23" rx="6" fill="url(#a_icon_nos)" stroke="#d9f6ff" stroke-width="1"/>
      <rect x="36.5" y="16.5" width="7" height="5" rx="1.5" fill="#e6edf2"/>
      <polygon points="41,25 36,33 40,33 38.5,40 44.5,31.5 40.5,31.5" fill="#fff7b8"/>
    `,
  },
  {
    id: 'icon_oil',
    accentTop: '#ffe57f', accentMid: '#e09b12', accentBot: '#6e4202', glow: '#ffb71c',
    emblem: `
      <path d="M27 32H45L53 26L56 28L47 39H27Z" fill="url(#a_icon_oil)" stroke="#fff0b8" stroke-width="0.9" stroke-linejoin="round"/>
      <path d="M27 32H22V37H27" fill="none" stroke="#e8edf2" stroke-width="2" stroke-linejoin="round"/>
      <path d="M55 31C55 31 58.5 35.5 58.5 38C58.5 40 56.9 41.5 55 41.5C53.1 41.5 51.5 40 51.5 38C51.5 35.5 55 31 55 31Z" fill="#ffcf33"/>
    `,
  },
];

for (const icon of icons) {
  writeFileSync(join(outDir, `${icon.id}.svg`), badge(icon), 'utf8');
}
console.log(`Generated ${icons.length} unified GT-Beyond SVG icons in ${outDir}`);
