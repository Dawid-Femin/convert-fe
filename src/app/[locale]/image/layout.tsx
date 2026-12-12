import { pageMetadata } from "@/i18n/metadata";

// The page is a client component, so its translated metadata lives here
export const generateMetadata = pageMetadata("ImagePage");

export default function ImageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
