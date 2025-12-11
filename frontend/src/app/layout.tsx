'use client';

import JoyrideWrapper from '@/components/custom/JoyrideWrapper';
import RouteChangeLoader from '@/components/custom/routeChangeLoader';
import { Toaster } from '@/components/ui/sonner';
import { LoadingProvider } from '@/context/loadingContext/loadingContext';
import { useNonce } from '@/utils/nonce';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const nonce = useNonce();

  return (
    <html lang="en">
      <head>
        <meta property="csp-nonce" content={nonce} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} h-screen w-screen antialiased`}
        suppressHydrationWarning
      >
        <JoyrideWrapper />
        <LoadingProvider>
          <RouteChangeLoader />
          {children}
        </LoadingProvider>
        <Toaster />
      </body>
    </html>
  );
}
