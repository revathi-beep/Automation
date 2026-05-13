import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import DashboardLayout from '@/components/DashboardLayout';
import './globals.css';

const dmSans = DM_Sans({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'PatternLab Automation Hub',
  description: 'Inbound lead marketing automation dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.className}>
      <body suppressHydrationWarning>
        <DashboardLayout>{children}</DashboardLayout>
      </body>
    </html>
  );
}
