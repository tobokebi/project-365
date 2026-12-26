import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Project 365 — Your direction', description: 'An open-source personal growth and resolution tracker.', applicationName: 'Project 365' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
