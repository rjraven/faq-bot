import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ask us',
  description: 'FAQ chatbot demo: answers only from the shop FAQ and hands off to a human when it is not sure.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
