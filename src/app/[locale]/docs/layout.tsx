import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Documentation - Media Converter",
  description: "Frontend documentation for Media Converter application",
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
