import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Media Converter",
  description: "Convert and compress images, videos and audio",
};

// This layout only exists to satisfy Next.js requirements
// Actual layout is in app/[locale]/layout.tsx
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
