import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dashboard Laporan Iklan',
  description: 'Dashboard Laporan Iklan \u2014 GTM',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
