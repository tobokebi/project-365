import type { Config } from 'tailwindcss';
const config: Config = { content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { canvas: '#090a0b', panel: '#111315', muted: '#858b8d', gold: '#d8b56b' }, boxShadow: { glow: '0 0 50px rgba(216,181,107,.08)' } } }, plugins: [] };
export default config;
