# Media Converter - Frontend Documentation

## Table of Contents

1. [Overview](#overview)
2. [Technologies](#technologies)
3. [Project Structure](#project-structure)
4. [Features](#features)
5. [Architecture](#architecture)
6. [API Client](#api-client)
7. [Components](#components)
8. [Pages](#pages)
9. [Installation and Setup](#installation-and-setup)

---

## Overview

**Media Converter** is a web application for converting and compressing media files. The frontend built with Next.js 16 communicates with a backend (NestJS) for file processing.

**Key Features:**
- Image conversion (JPEG, PNG, WebP, AVIF, TIFF)
- Image compression with quality control
- Video conversion (MP4, WebM, AVI, MOV, MKV) with quality, resolution, and trim options
- Audio conversion (MP3, WAV, FLAC, AAC, OGG)
- Dark/light mode
- Responsive design
- Drag & drop
- Batch processing (multiple files at once)
- Download as ZIP

---

## Technologies

### Core
- **Next.js 16.2.0** — React framework with App Router
- **React 19.2.4** — UI library
- **TypeScript 5** — Type safety

### UI & Styling
- **Tailwind CSS 4** — Utility-first CSS
- **Shadcn UI** — Components based on Base UI
- **Lucide React** — Icons
- **next-themes** — Theme management

### State Management & Data Fetching
- **TanStack React Query 5** — Server state management
- **Axios** — HTTP client

### Utilities
- **JSZip** — ZIP archive generation
- **clsx** + **tailwind-merge** — Conditional styles
- **sonner** — Toast notifications

---

## Project Structure

```
convert-fe/
├── public/                    # Static files (SVG, icons)
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── audio/             # Audio conversion page
│   │   ├── compress/          # Image compression page
│   │   ├── image/             # Image conversion page
│   │   ├── video/             # Video conversion page
│   │   ├── layout.tsx         # Root layout (Navbar, Footer, Providers)
│   │   ├── page.tsx           # Home page (landing)
│   │   ├── not-found.tsx      # 404 page
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── ui/                # Shadcn UI components (Button, Card, Select, Slider, etc.)
│   │   ├── conversion-warnings.tsx  # Format conversion warnings
│   │   ├── footer.tsx         # Footer
│   │   ├── mobile-nav.tsx     # Mobile menu (overlay)
│   │   ├── navbar.tsx         # Navigation bar
│   │   ├── providers.tsx      # React Query + Theme Provider
│   │   └── theme-toggle.tsx   # Theme toggle button
│   ├── hooks/
│   │   ├── use-lock-body-scroll.ts  # Lock body scroll when mobile menu is open
│   │   └── use-media-query.ts       # Media query hook
│   ├── lib/
│   │   ├── api.ts             # API client (axios + functions)
│   │   └── utils.ts           # cn() — merge classNames
│   └── ...
├── .env.local                 # Environment variables (NEXT_PUBLIC_API_URL)
├── components.json            # Shadcn configuration
├── next.config.ts             # Next.js configuration
├── package.json
├── tailwind.config.ts         # Tailwind configuration
└── tsconfig.json
```

---

## Features

### 1. Image Conversion (`/image`)
- **Supported input formats:** JPEG, PNG, WebP, GIF, TIFF, BMP, AVIF, SVG
- **Output formats:** JPEG, PNG, WebP, AVIF, TIFF
- **Options:**
  - Target format selection for each file
  - Quality control (1-100) for JPEG, WebP, AVIF
  - Batch conversion (all files at once)
- **Limits:** max 20 MB per file

**Workflow:**
1. Drag files or click to select
2. Choose target format (globally or per file)
3. Adjust quality (if format supports it)
4. Convert (all at once or individually)
5. Download individually or as ZIP

### 2. Image Compression (`/compress`)
- **Supported formats:** JPEG, PNG, WebP, AVIF, TIFF
- **Options:**
  - Quality control (1-100) for JPEG, WebP, AVIF
  - Palette reduction (PNG) — 256 colors
- **Limits:** max 20 MB per file

**Workflow:** Similar to conversion, but output format = input format.

### 3. Video Conversion (`/video`)
- **Supported input formats:** MP4, AVI, MOV, MKV, WebM, FLV, WMV, 3GP, M4V, TS, OGG, VOB
- **Output formats (video):** MP4, WebM, AVI, MOV, MKV, FLV, WMV
- **Output formats (audio):** MP3, WAV, FLAC, AAC, OGG
- **Options:**
  - CRF (0-51) — video quality (lower = better quality, larger file)
  - Resolution (original, 1080p, 720p, 480p, 360p)
  - Trim — start/end time
- **Limits:** max 500 MB per file

**Workflow:**
1. Drag video files
2. Choose target format (video or audio-only)
3. Adjust quality (CRF), resolution, trimming
4. Convert — job processed in background (status polling)
5. Download after completion

**Asynchronous processing:**
- After uploading file, backend returns `jobId`
- Frontend polls (every 1.5s) endpoint `/video/jobs/{jobId}` for status
- Status: `pending` → `active` → `completed` / `failed`
- After completion, result `Blob` is downloaded

### 4. Audio Conversion (`/audio`)
- **Supported input formats:** MP3, WAV, FLAC, AAC, OGG, WMA, M4A, OPUS, AIFF
- **Output formats:** MP3, WAV, FLAC, AAC, OGG
- **Options:**
  - Bitrate (32-320 kbps) for MP3, AAC, OGG, OPUS
- **Limits:** max 100 MB per file

**Workflow:** Similar to video (async with polling).

---

## Architecture

### Client-Server

```
┌──────────────────────────┐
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
└──────────────────────────┘
```

### Data Flow

**Images (synchronous):**
1. User selects files
2. Frontend sends `FormData` to `/convert` or `/compress`
3. Backend processes and returns `Blob`
4. Frontend creates download URL

**Video/Audio (asynchronous):**
1. User selects files
2. Frontend sends `FormData` to `/video/convert` or `/audio/convert`
3. Backend returns `{ jobId, status: "pending" }`
4. Frontend starts polling every 1.5s → `/video/jobs/{jobId}`
5. Backend updates status: `pending` → `active` → `completed`
6. After `completed`, frontend downloads result from `/video/jobs/{jobId}/download`

---

## API Client

**Location:** `src/lib/api.ts`

### Configuration
```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
export const api = axios.create({ baseURL: API_BASE_URL });
```

### API Functions

#### Images
- `getFormats(): Promise<Formats>` — returns supported input/output formats
- `getImageMetadata(file: File): Promise<ImageMetadata>` — metadata (dimensions, channels, size)
- `convertImage(file: File, targetFormat: string, quality?: number): Promise<Blob>`
- `compressImage(file: File, quality?: number, palette?: boolean): Promise<Blob>`

#### Video
- `getVideoFormats(): Promise<VideoFormats>`
- `submitVideoConversion(file, targetFormat, quality?, resolution?, startTime?, endTime?): Promise<{ jobId, status }>`
- `submitExtractAudio(file, format, bitrate?): Promise<{ jobId, status }>`
- `getVideoJobStatus(jobId: string): Promise<VideoJobStatus>` — status + progress
- `downloadVideoJob(jobId: string): Promise<Blob>`

#### Audio
- `getAudioFormats(): Promise<AudioFormats>`
- `submitAudioConversion(file, targetFormat, bitrate?): Promise<{ jobId, status }>`
- `getAudioJobStatus(jobId: string): Promise<AudioJobStatus>`
- `downloadAudioJob(jobId: string): Promise<Blob>`

---

## Components

### UI Components (`src/components/ui/`)
Shadcn UI component set based on Base UI:

- **Button** — buttons with variants (default, outline, ghost)
- **Card** + CardHeader, CardTitle, CardDescription, CardContent
- **Select** — dropdown with SelectTrigger, SelectContent, SelectItem
- **Slider** — slider for quality, bitrate, trimming
- **Label** — form labels
- **Sonner** — toast notifications

### Layout Components

#### `Navbar` (`src/components/navbar.tsx`)
- Sticky navigation bar
- Links: Image, Video, Audio, Compress, History
- Theme toggle (ThemeToggle)
- Mobile menu (hamburger) — toggles `MobileNav`

#### `MobileNav` (`src/components/mobile-nav.tsx`)
- Full-screen overlay menu (mobile)
- Closes on overlay click or desktop transition

#### `Footer` (`src/components/footer.tsx`)
- Footer with links: Terms, Privacy, Contact

#### `Providers` (`src/components/providers.tsx`)
- Wraps app in `ThemeProvider` (next-themes) and `QueryClientProvider` (React Query)

### Functional Components

#### `ConversionWarnings` (`src/components/conversion-warnings.tsx`)
- Displays warnings and info for format conversions
- Example: AVIF → JPEG = "Transparency will be lost"
- Helper functions: `getImageWarnings()`, `getVideoWarnings()`, `getImageInfos()`

#### `ThemeToggle` (`src/components/theme-toggle.tsx`)
- Theme toggle button (light/dark/system)

---

## Pages

### Home Page (`src/app/page.tsx`)
Landing page with tiles:
- Image Converter
- Image Compressor
- Video Converter
- Audio Converter

Each tile leads to the corresponding subpage.

### `/image` (`src/app/image/page.tsx`)
Image conversion — full functionality described in "Features" section.

**State:**
```typescript
interface FileEntry {
  id: string;
  file: File;
  preview: string;             // URL.createObjectURL
  sourceFormat: string;
  targetFormat: string;
  quality: number;             // 1-100
  status: "ready" | "converting" | "done" | "error";
  result?: Blob;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
}
```

**Key functions:**
- `addFiles()` — validation (max 20 MB), preview creation, metadata fetching
- `convertAllMutation` — batch conversion with `Promise.allSettled`
- `downloadFile()` — single file download
- `downloadAll()` — ZIP with JSZip

### `/compress` (`src/app/compress/page.tsx`)
Image compression — similar workflow to `/image`, but without format change.

**Additional options:**
- PNG: checkbox "Reduce to 256 colors" (palette)

### `/video` (`src/app/video/page.tsx`)
Video conversion — asynchronous jobs.

**State:**
```typescript
interface FileEntry {
  id: string;
  file: File;
  sourceFormat: string;
  targetFormat: string;
  quality: number;             // CRF 0-51
  resolution: string;          // "", "1920x1080", "1280x720", etc.
  trimStart: number;           // seconds
  trimEnd: number;
  trimEnabled: boolean;
  duration: number;
  status: "ready" | "uploading" | "pending" | "active" | "completed" | "failed";
  jobId?: string;
  progress: number;            // 0-100
  result?: Blob;
  error?: string;
  width?: number;
  height?: number;
}
```

**Key mechanisms:**
- `getVideoInfo()` — extract video metadata from `<video>` element
- Polling — `useEffect` starts `setInterval` for active jobs (`pending`, `active`)
- `formatTime()` — seconds → "MM:SS" or "H:MM:SS"

### `/audio` (`src/app/audio/page.tsx`)
Audio conversion — similar to video (async + polling).

**State:**
```typescript
interface FileEntry {
  id: string;
  file: File;
  sourceFormat: string;
  targetFormat: string;
  bitrate: number;             // 32-320 kbps
  status: "ready" | "uploading" | "pending" | "active" | "completed" | "failed";
  jobId?: string;
  progress: number;
  result?: Blob;
  error?: string;
}
```

---

## Installation and Setup

### Requirements
- Node.js 20+
- npm, yarn, pnpm, or bun

### Installation
```bash
cd convert-fe
npm install
```

### Configuration
Create `.env.local` file:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Development
```bash
npm run dev
```
Application available at `http://localhost:3001` (if backend runs on port 3000).

### Production build
```bash
npm run build
npm start
```

### Linting
```bash
npm run lint
```

---

## Environment Variables

| Variable | Description | Default value |
|---------|-------------|---------------|
| `NEXT_PUBLIC_API_URL` | Backend URL | `http://localhost:3000` |

---

## Limits

| File type | Max size |
|-----------|----------|
| Images    | 20 MB    |
| Audio     | 100 MB   |
| Video     | 500 MB   |

These limits are also defined on the backend side.

---

## Future Development

### Planned features
- Conversion history (localStorage or backend)
- Video preview before conversion
- Audio metadata editing (ID3 tags)
- Batch download as ZIP for video/audio
- More formats (HEIC, WebM audio, etc.)

### Possible optimizations
- Server-side rendering for better SEO
- Web Workers for video preview
- Progressive upload (chunked) for large files
- WebSockets instead of polling (real-time progress)

---

## License

**Private** — all rights reserved.
