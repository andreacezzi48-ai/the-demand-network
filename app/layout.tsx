import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'The Demand Network — La domanda conta', description: 'Dichiara cosa cerchi, a quali condizioni. La domanda reale apre nuove opportunità.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="it"><body>{children}</body></html>; }
