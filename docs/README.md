# Media Converter - Frontend Documentation

Developer documentation for `convert-fe`. User-facing help is the in-app
page `/[locale]/help`; internationalization details are in [I18N.md](./I18N.md).

## Table of Contents

1. [Overview](#overview)
2. [Technologies](#technologies)
3. [Project Structure](#project-structure)
4. [Features](#features)
5. [Architecture](#architecture)
6. [API Client](#api-client)
7. [Components](#components)
8. [Installation and Setup](#installation-and-setup)
9. [Environment Variables](#environment-variables)
10. [Limits](#limits)
11. [Future Development](#future-development)

---

## Overview

**Media Converter** is a web application for converting and compressing media
files. The Next.js frontend talks to the NestJS backend (`convert-be`), which
does all file processing.

**Key features:**
- Image conversion and compression
- Video conversion with quality, resolution and trim options, including
  audio-only output
- Audio conversion with bitrate control
- English and Polish UI (`/en/...`, `/pl/...`)
- Dark/light mode, responsive layout with a fullscreen mobile menu
- Drag & drop, batch processing, download as ZIP

---

## Technologies

### Core
- **Next.js 16.2** (App Router, Turbopack) with a `proxy.ts` for locale routing
- **React 19.2**
- **TypeScript 5**
- **next-intl 4** — translations and locale-aware routing

### UI & Styling
- **Tailwind CSS 4**
- **shadcn/ui** components built on **Base UI**
- **Lucide React** — icons
- **next-themes** — theme switching

### Data
- **TanStack React Query 5** — fetching supported formats, image mutations
- **Axios** — HTTP client

### Utilities
- **JSZip** — ZIP downloads
- **clsx** + **tailwind-merge** — `cn()` class helper
- **sonner** — toast notifications

---

## Project Structure

```
convert-fe/
├── docs/                         # Developer docs (this file, I18N.md)
├── public/                       # Static assets
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Root layout: passes children through
│   │   ├── not-found.tsx         # Fallback 404 for requests without a locale
│   │   ├── globals.css
│   │   └── [locale]/
│   │       ├── layout.tsx        # <html lang>, providers, navbar, footer
│   │       ├── page.tsx          # Home page (tool tiles)
│   │       ├── not-found.tsx     # Translated 404 page
│   │       ├── [...rest]/        # Catch-all: unknown paths -> notFound()
│   │       ├── image/            # Image conversion
│   │       ├── compress/         # Image compression
│   │       ├── video/            # Video conversion
│   │       ├── audio/            # Audio conversion
│   │       └── help/             # User help page
│   ├── components/
│   │   ├── ui/                   # shadcn/ui: button, card, label, select, slider, sonner
│   │   ├── converter/            # Shared by the converter pages
│   │   │   ├── drop-zone.tsx     # DropZone: drag & drop / click / keyboard file picker
│   │   │   └── file-row.tsx      # SizeChange, FileStatus, FileActions
│   │   ├── conversion-warnings.tsx
│   │   ├── footer.tsx
│   │   ├── language-selector.tsx
│   │   ├── mobile-nav.tsx
│   │   ├── navbar.tsx
│   │   ├── providers.tsx         # ThemeProvider + QueryClientProvider
│   │   └── theme-toggle.tsx
│   ├── hooks/
│   │   ├── use-file-list.ts      # File list state for converter pages
│   │   ├── use-job-polling.ts    # Polls video/audio jobs, downloads results
│   │   ├── use-lock-body-scroll.ts
│   │   └── use-media-query.ts
│   ├── i18n/
│   │   ├── config.ts             # Locales and their display names
│   │   ├── routing.ts            # defineRouting(): single routing config
│   │   ├── navigation.ts         # Locale-aware Link, usePathname, useRouter
│   │   ├── metadata.ts           # pageMetadata(): translated <title>/description
│   │   ├── request.ts            # Loads messages for the request locale
│   │   └── locales/              # en.json, pl.json
│   ├── lib/
│   │   ├── api.ts                # Axios client and API functions
│   │   ├── files.ts              # formatSize, baseName, downloadBlob, downloadZip
│   │   └── utils.ts              # cn()
│   └── proxy.ts                  # next-intl middleware (locale redirects)
├── .env.example                  # NEXT_PUBLIC_API_URL
├── next.config.ts                # next-intl plugin, /docs -> /help redirect
└── package.json
```

---

## Features

All converter pages are client components with the same flow: add files
(drag & drop or file picker), choose the output format globally or per file,
adjust options, convert, then download files one by one or as a ZIP. The
shared parts are described under [Converter building blocks](#converter-building-blocks).

### Image conversion (`/image`)
- **Input:** JPEG, PNG, WebP, GIF, TIFF, BMP, AVIF, SVG
- **Output:** JPEG, PNG, WebP, AVIF, TIFF
- **Options:** quality 1–100 for JPEG, WebP, AVIF (default 80)
- Synchronous: each file is sent to the backend and the converted `Blob`
  comes back in the response (`Promise.allSettled` for batches)
- Format warnings, e.g. transparency loss, see `ConversionWarnings`

### Image compression (`/compress`)
- **Formats:** JPEG, PNG, WebP, AVIF, TIFF (output keeps the input format)
- **Options:** quality 1–100 for JPEG, WebP, AVIF; PNG palette reduction to
  256 colors
- Shows size before/after and the saving per file and in total

### Video conversion (`/video`)
- **Input:** MP4, AVI, MOV, MKV, WebM, FLV, WMV, 3GP, M4V, TS, OGG, VOB
- **Output (video):** MP4, WebM, AVI, MOV, MKV, FLV, TS, GIF
- **Output (audio only):** MP3, WAV, FLAC, AAC, OGG
- **Options:**
  - Quality (CRF), per format: MP4 0–51 (default 23), WebM 0–63 (default 32);
    switching the target format resets quality to that format's default
  - Resolution: original, 1080p, 720p, 480p, 360p. "Original" is stored as
    `""` and never sent. An info notice appears only when the chosen size
    is larger than the source (size read from the browser's `<video>`
    metadata; hidden when unknown)
  - Trim with a range slider (whole seconds), also for audio-only output
- Asynchronous, see [Data flow](#data-flow)

### Audio conversion (`/audio`)
- **Input:** MP3, WAV, FLAC, AAC, OGG, WMA, M4A, OPUS, AIFF
- **Output:** MP3, WAV, FLAC, AAC, OGG, M4A, OPUS
- **Options:** bitrate 32–320 kbps (default 192)
- Asynchronous, same flow as video

### Help (`/help`)
Static, translated user page: supported formats and limits, options, how it
works and file retention. Its format lists and retention times mirror the
backend; update both together. The old `/[locale]/docs` URL redirects here.

---

## Architecture

### Client-server

```
┌──────────────────────────┐
│     Next.js Frontend     │
│  static pages + client   │
│  components per tool     │
└────────────┬─────────────┘
             │ HTTP (axios), NEXT_PUBLIC_API_URL
┌────────────▼─────────────┐
│   Backend API (NestJS)   │
│  - sharp (images)        │
│  - ffmpeg (video/audio)  │
│  - BullMQ + Redis (jobs) │
└──────────────────────────┘
```

All `[locale]` pages are prerendered at build time (`setRequestLocale` in the
locale layout and server pages); conversions happen in the browser against
the backend API.

### Data flow

**Images (synchronous):**
1. `POST /convert` or `POST /compress` with `FormData`
2. The response body is the converted file (`responseType: "blob"`)

**Video/audio (asynchronous jobs):**
1. `POST /video/convert` or `POST /audio/convert` with `FormData`
2. Backend responds `202 { jobId, status: "pending" }` (`jobId` is a UUID)
3. `useJobPolling` polls `GET /{video|audio}/jobs/{jobId}` every 1.5 s:
   `pending` → `active` (with `progress` 0–100) → `completed` / `failed`
4. On `completed` it downloads `GET /{video|audio}/jobs/{jobId}/download`
   once, in the background

Converted video/audio files stay on the backend for about 30 minutes.

---

## API Client

**Location:** `src/lib/api.ts`

```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
export const api = axios.create({ baseURL: API_BASE_URL });
```

### Images
- `getFormats()` — supported input/output formats
- `getImageMetadata(file)` — dimensions, channels, alpha, size
- `convertImage(file, targetFormat, quality?)` → `Blob`
- `compressImage(file, quality?, palette?)` → `Blob`

### Video
- `getVideoFormats()`
- `submitVideoConversion(file, targetFormat, quality?, resolution?, startTime?, endTime?)`
  → `{ jobId, status }`. Audio-only output uses the same call with an audio
  `targetFormat`
- `getVideoJobStatus(jobId)` — status and progress
- `downloadVideoJob(jobId)` → `Blob`

### Audio
- `getAudioFormats()`
- `submitAudioConversion(file, targetFormat, bitrate?)` → `{ jobId, status }`
- `getAudioJobStatus(jobId)`
- `downloadAudioJob(jobId)` → `Blob`

---

## Components

### Layout
- **`Navbar`** — sticky bar with links (Image, Video, Audio, Compress, Help),
  language selector, theme toggle and the mobile menu button. Links come
  from `@/i18n/navigation`, so hrefs are locale-less (`"/video"`)
- **`MobileNav`** — fullscreen overlay below the `sm` breakpoint: focus
  trap, closes on Escape or link click, closes automatically when the
  viewport reaches `sm`; body scroll is locked while open
- **`LanguageSelector`** — switches locale with `router.push(pathname, { locale })`
- **`ThemeToggle`** — toggles light/dark (initial theme follows the system)
- **`Footer`**, **`Providers`** (next-themes + React Query)

### Converter building blocks

The four converter pages share these; each page keeps its own toolbar and
per-file options (quality, resolution, trim, bitrate, palette).

- **`useFileList<T>(onRemove?)`** (`src/hooks/use-file-list.ts`) — the file
  list state: `files`, `addFiles`, `updateFile`, `removeFile`, `clearFiles`.
  `onRemove` runs for every entry leaving the list; image and compress use it
  to revoke preview object URLs
- **`useJobPolling`** (`src/hooks/use-job-polling.ts`) — for video and audio:
  polls pending/active jobs every 1.5 s, updates status and progress, and
  downloads each completed result exactly once (a job already downloading is
  not requested again, and a tick is skipped while the previous one is still
  waiting). A failed job gets a translated message chosen by the backend's
  `errorCode` (`Common.jobErrors`), never the backend's own text
- **`DropZone`** (`src/components/converter/drop-zone.tsx`) — takes `accept`,
  `onFiles`, `title`, `hint`
- **`SizeChange`, `FileStatus`, `FileActions`**
  (`src/components/converter/file-row.tsx`) — the right side of a file row.
  `FileStatus` uses a shared `FileRowState` (`ready`, `uploading`, `working`,
  `done`, `error`); each page maps its own statuses with a `FILE_ROW_STATE`
  record
- **`src/lib/files.ts`** — `formatSize`, `baseName`, `downloadBlob`,
  `downloadZip` (duplicate names in the archive get a suffix:
  `photo (2).webp`)

### `ConversionWarnings`
`getImageWarnings`, `getImageInfos` and `getVideoWarnings` return
`{ key, values? }` notices; the component translates them from the
`ConversionWarnings` namespace. Example: PNG → JPEG gives `transparencyLoss`.

### UI (`src/components/ui/`)
shadcn/ui on Base UI: Button, Card, Label, Select, Slider, Sonner. For a
Select whose trigger should show a label rather than the raw value, pass
`items` (see the resolution select on the video page).

---

## Installation and Setup

### Requirements
- Node.js 20+
- pnpm (the repository uses `pnpm-lock.yaml`)
- A running `convert-be` backend (with Redis) for conversions

### Install
```bash
pnpm install
```

### Configure
```bash
cp .env.example .env.local   # adjust NEXT_PUBLIC_API_URL if needed
```

### Develop
```bash
pnpm dev        # http://localhost:3000
```
The backend allows `http://localhost:3000` by default (its `CORS_ORIGINS`);
running the frontend elsewhere needs that origin added on the backend.

### Production
```bash
pnpm build
pnpm start
```

### Lint
```bash
pnpm lint
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Base URL of the convert-be API, inlined at build time | `http://localhost:3001` |

---

## Limits

| File type | Max size |
|-----------|----------|
| Images    | 20 MB    |
| Audio     | 100 MB   |
| Video     | 500 MB   |

The pages reject larger files before upload; the backend enforces the same
limits (HTTP 413).

---

## Future Development

- Server-sent events or WebSockets instead of polling for job progress
- Chunked uploads for large files
- More formats (e.g. HEIC)
- Video preview before conversion
