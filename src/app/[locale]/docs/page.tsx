import { BookOpen } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DocsPage() {
  return (
    <main className="flex-1 p-4 max-w-5xl mx-auto w-full">
      <section className="w-full rounded-lg border bg-gradient-to-br from-muted/50 to-muted px-6 py-8 text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-2">
          <BookOpen className="h-8 w-8" />
          <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
        </div>
        <p className="mt-2 text-muted-foreground">
          Frontend architecture, features, and technical reference
        </p>
      </section>

      <div className="prose prose-neutral dark:prose-invert max-w-none">
        <Card>
          <CardHeader>
            <CardTitle>Table of Contents</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              <li><a href="#overview" className="text-primary hover:underline">Overview</a></li>
              <li><a href="#technologies" className="text-primary hover:underline">Technologies</a></li>
              <li><a href="#project-structure" className="text-primary hover:underline">Project Structure</a></li>
              <li><a href="#features" className="text-primary hover:underline">Features</a></li>
              <li><a href="#architecture" className="text-primary hover:underline">Architecture</a></li>
              <li><a href="#api-client" className="text-primary hover:underline">API Client</a></li>
              <li><a href="#components" className="text-primary hover:underline">Components</a></li>
              <li><a href="#pages" className="text-primary hover:underline">Pages</a></li>
              <li><a href="#installation" className="text-primary hover:underline">Installation and Setup</a></li>
            </ul>
          </CardContent>
        </Card>

        <section id="overview" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Overview</h2>
          <Card>
            <CardContent className="pt-6">
              <p className="mb-4">
                <strong>Media Converter</strong> is a web application for converting and compressing media files. 
                The frontend built with Next.js 16 communicates with a backend (NestJS) for file processing.
              </p>
              <h3 className="text-lg font-semibold mb-2">Key Features:</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Image conversion (JPEG, PNG, WebP, AVIF, TIFF)</li>
                <li>Image compression with quality control</li>
                <li>Video conversion (MP4, WebM, AVI, MOV, MKV) with quality, resolution, and trim options</li>
                <li>Audio conversion (MP3, WAV, FLAC, AAC, OGG)</li>
                <li>Dark/light mode</li>
                <li>Responsive design</li>
                <li>Drag &amp; drop</li>
                <li>Batch processing (multiple files at once)</li>
                <li>Download as ZIP</li>
              </ul>
            </CardContent>
          </Card>
        </section>

        <section id="technologies" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Technologies</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Core</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><strong>Next.js 16.2.0</strong> — React framework with App Router</li>
                  <li><strong>React 19.2.4</strong> — UI library</li>
                  <li><strong>TypeScript 5</strong> — Type safety</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">UI &amp; Styling</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><strong>Tailwind CSS 4</strong> — Utility-first CSS</li>
                  <li><strong>Shadcn UI</strong> — Components based on Base UI</li>
                  <li><strong>Lucide React</strong> — Icons</li>
                  <li><strong>next-themes</strong> — Theme management</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">State Management</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><strong>TanStack React Query 5</strong> — Server state management</li>
                  <li><strong>Axios</strong> — HTTP client</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Utilities</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><strong>JSZip</strong> — ZIP archive generation</li>
                  <li><strong>clsx + tailwind-merge</strong> — Conditional styles</li>
                  <li><strong>sonner</strong> — Toast notifications</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="project-structure" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Project Structure</h2>
          <Card>
            <CardContent className="pt-6">
              <pre className="text-xs bg-muted p-4 rounded-lg overflow-x-auto">
{`convert-fe/
├── public/                    # Static files (SVG, icons)
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── audio/             # Audio conversion page
│   │   ├── compress/          # Image compression page
│   │   ├── image/             # Image conversion page
│   │   ├── video/             # Video conversion page
│   │   ├── docs/              # This documentation page
│   │   ├── layout.tsx         # Root layout (Navbar, Footer, Providers)
│   │   ├── page.tsx           # Home page (landing)
│   │   ├── not-found.tsx      # 404 page
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── ui/                # Shadcn UI components
│   │   ├── conversion-warnings.tsx
│   │   ├── footer.tsx
│   │   ├── mobile-nav.tsx
│   │   ├── navbar.tsx
│   │   ├── providers.tsx
│   │   └── theme-toggle.tsx
│   ├── hooks/
│   │   ├── use-lock-body-scroll.ts
│   │   └── use-media-query.ts
│   ├── lib/
│   │   ├── api.ts             # API client
│   │   └── utils.ts           # Utilities
│   └── ...
├── .env.local                 # Environment variables
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json`}
              </pre>
            </CardContent>
          </Card>
        </section>

        <section id="features" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Features</h2>
          
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">1. Image Conversion <code className="text-sm font-mono">/image</code></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div>
                    <strong>Supported input formats:</strong> JPEG, PNG, WebP, GIF, TIFF, BMP, AVIF, SVG
                  </div>
                  <div>
                    <strong>Output formats:</strong> JPEG, PNG, WebP, AVIF, TIFF
                  </div>
                  <div>
                    <strong>Options:</strong>
                    <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                      <li>Target format selection for each file</li>
                      <li>Quality control (1-100) for JPEG, WebP, AVIF</li>
                      <li>Batch conversion (all files at once)</li>
                    </ul>
                  </div>
                  <div>
                    <strong>Limits:</strong> max 20 MB per file
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">2. Image Compression <code className="text-sm font-mono">/compress</code></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div>
                    <strong>Supported formats:</strong> JPEG, PNG, WebP, AVIF, TIFF
                  </div>
                  <div>
                    <strong>Options:</strong>
                    <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                      <li>Quality control (1-100) for JPEG, WebP, AVIF</li>
                      <li>Palette reduction (PNG) — 256 colors</li>
                    </ul>
                  </div>
                  <div>
                    <strong>Limits:</strong> max 20 MB per file
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">3. Video Conversion <code className="text-sm font-mono">/video</code></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div>
                    <strong>Supported input formats:</strong> MP4, AVI, MOV, MKV, WebM, FLV, WMV, 3GP, M4V, TS, OGG, VOB
                  </div>
                  <div>
                    <strong>Output formats (video):</strong> MP4, WebM, AVI, MOV, MKV, FLV, WMV
                  </div>
                  <div>
                    <strong>Output formats (audio-only):</strong> MP3, WAV, FLAC, AAC, OGG
                  </div>
                  <div>
                    <strong>Options:</strong>
                    <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                      <li>CRF (0-51) — video quality (lower = better quality, larger file)</li>
                      <li>Resolution (original, 1080p, 720p, 480p, 360p)</li>
                      <li>Trim — start/end time</li>
                    </ul>
                  </div>
                  <div>
                    <strong>Limits:</strong> max 500 MB per file
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded text-muted-foreground">
                    <strong>Note:</strong> Video conversion is asynchronous. Files are processed in the background, 
                    and the UI polls for status updates every 1.5 seconds.
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">4. Audio Conversion <code className="text-sm font-mono">/audio</code></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div>
                    <strong>Supported input formats:</strong> MP3, WAV, FLAC, AAC, OGG, WMA, M4A, OPUS, AIFF
                  </div>
                  <div>
                    <strong>Output formats:</strong> MP3, WAV, FLAC, AAC, OGG
                  </div>
                  <div>
                    <strong>Options:</strong>
                    <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                      <li>Bitrate (32-320 kbps) for MP3, AAC, OGG, OPUS</li>
                    </ul>
                  </div>
                  <div>
                    <strong>Limits:</strong> max 100 MB per file
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="architecture" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Architecture</h2>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Client-Server Communication</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs bg-muted p-4 rounded-lg overflow-x-auto mb-4">
{`┌──────────────────────────┐
│     Next.js Frontend     │
│   (Client Components)    │
└────────────┬─────────────┘
             │ HTTP (axios)
             │
┌────────────▼─────────────┐
│   Backend API (NestJS)   │
│  - Sharp (images)        │
│  - FFmpeg (video/audio)  │
│  - BullMQ (job queue)    │
└──────────────────────────┘`}
              </pre>
              
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">Images (synchronous):</h4>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                    <li>User selects files</li>
                    <li>Frontend sends FormData to <code>/convert</code> or <code>/compress</code></li>
                    <li>Backend processes and returns Blob</li>
                    <li>Frontend creates download URL</li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Video/Audio (asynchronous):</h4>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                    <li>User selects files</li>
                    <li>Frontend sends FormData to <code>/video/convert</code> or <code>/audio/convert</code></li>
                    <li>Backend returns <code>{'{ jobId, status: "pending" }'}</code></li>
                    <li>Frontend starts polling every 1.5s → <code>/video/jobs/{'{jobId}'}</code></li>
                    <li>Backend updates status: pending → active → completed</li>
                    <li>After completion, frontend downloads result from <code>/video/jobs/{'{jobId}'}/download</code></li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="api-client" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">API Client</h2>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Location: <code className="text-sm">src/lib/api.ts</code></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">Configuration:</h4>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
{`const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
export const api = axios.create({ baseURL: API_BASE_URL });`}
                  </pre>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Image API:</h4>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                    <li><code>getFormats()</code> — supported input/output formats</li>
                    <li><code>getImageMetadata(file)</code> — metadata (dimensions, channels, size)</li>
                    <li><code>convertImage(file, targetFormat, quality?)</code> — convert image</li>
                    <li><code>compressImage(file, quality?, palette?)</code> — compress image</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Video API:</h4>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                    <li><code>getVideoFormats()</code> — supported formats</li>
                    <li><code>submitVideoConversion(...)</code> — start conversion job</li>
                    <li><code>getVideoJobStatus(jobId)</code> — check job status + progress</li>
                    <li><code>downloadVideoJob(jobId)</code> — download result</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Audio API:</h4>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                    <li><code>getAudioFormats()</code> — supported formats</li>
                    <li><code>submitAudioConversion(...)</code> — start conversion job</li>
                    <li><code>getAudioJobStatus(jobId)</code> — check job status + progress</li>
                    <li><code>downloadAudioJob(jobId)</code> — download result</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="components" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Components</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">UI Components</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">
                  Location: <code>src/components/ui/</code>
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  <li>Button</li>
                  <li>Card (+ Header, Title, Description, Content)</li>
                  <li>Select (+ Trigger, Content, Item)</li>
                  <li>Slider</li>
                  <li>Label</li>
                  <li>Sonner (toast notifications)</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Layout Components</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>
                    <strong>Navbar</strong> — sticky nav with links and theme toggle
                  </li>
                  <li>
                    <strong>MobileNav</strong> — full-screen overlay menu (mobile)
                  </li>
                  <li>
                    <strong>Footer</strong> — footer with links
                  </li>
                  <li>
                    <strong>Providers</strong> — wraps app in ThemeProvider + QueryClientProvider
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Functional Components</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>
                    <strong>ConversionWarnings</strong> — displays warnings for format conversions
                  </li>
                  <li>
                    <strong>ThemeToggle</strong> — theme toggle button (light/dark/system)
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="pages" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Pages</h2>
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Home Page <code className="text-sm">/</code></CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Landing page with tiles linking to Image Converter, Image Compressor, Video Converter, and Audio Converter.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Image Pages <code className="text-sm">/image</code> <code className="text-sm">/compress</code></CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">
                  Manage file uploads, configure conversion/compression options, and download results.
                </p>
                <p className="text-sm text-muted-foreground">
                  <strong>Key features:</strong> drag & drop, batch processing, quality control, individual or ZIP download.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Video/Audio Pages <code className="text-sm">/video</code> <code className="text-sm">/audio</code></CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">
                  Similar to image pages, but with asynchronous job processing.
                </p>
                <p className="text-sm text-muted-foreground">
                  <strong>Additional features:</strong> CRF/bitrate control, resolution selection, video trimming, 
                  real-time progress updates via polling.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="installation" className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Installation and Setup</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Requirements:</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground">
                    <li>Node.js 20+</li>
                    <li>npm, yarn, pnpm, or bun</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Installation:</h4>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
{`cd convert-fe
npm install`}
                  </pre>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Configuration:</h4>
                  <p className="text-sm text-muted-foreground mb-2">Create <code>.env.local</code> file:</p>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
{`NEXT_PUBLIC_API_URL=http://localhost:3000`}
                  </pre>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Development:</h4>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
{`npm run dev`}
                  </pre>
                  <p className="text-sm text-muted-foreground mt-2">
                    Application available at <code>http://localhost:3001</code>
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Production build:</h4>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
{`npm run build
npm start`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mt-8">
          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <p className="text-sm text-center text-muted-foreground">
                For more detailed information, see the full documentation in <code>/docs/README.md</code>
              </p>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
