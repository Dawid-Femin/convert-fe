import Link from 'next/link';
import './globals.css';

// Fallback for requests that never reach a valid [locale] segment, so no
// locale or translations are available. The root layout only passes
// children through, hence the <html>/<body> here. "/" lets the proxy
// redirect to the visitor's preferred locale.
export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center px-4 antialiased">
        <main className="text-center space-y-4">
          <h1 className="text-5xl font-bold tracking-tight">404</h1>
          <p className="text-muted-foreground text-lg">Page not found</p>
          <Link href="/" className="underline underline-offset-4">
            Home
          </Link>
        </main>
      </body>
    </html>
  );
}
