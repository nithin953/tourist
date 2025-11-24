import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Global Search Service',
  description: 'Backend search module with geocoding and place search functionality',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
