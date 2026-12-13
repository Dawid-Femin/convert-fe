# Media Converter — frontend

Next.js frontend for converting and compressing images, video and audio,
in English and Polish. File processing is done by the
[convert-be](https://github.com/Dawid-Femin/convert-be) backend (NestJS,
ffmpeg, sharp, BullMQ + Redis).

## Quick start

Requires Node.js 22, pnpm and a running convert-be backend.

```bash
pnpm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL, default http://localhost:3001
pnpm dev                     # http://localhost:3000
```

Other scripts: `pnpm build`, `pnpm start`, `pnpm lint`.

## Docker

The whole stack (Redis, API, this frontend) starts from the backend
repository; clone both repositories next to each other and run
`docker compose up --build` in `convert-be`, then open http://localhost:3000.

The frontend image alone:

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=http://localhost:3001 -t convert-fe .
docker run -p 3000:3000 convert-fe
```

`NEXT_PUBLIC_API_URL` is the URL the browser uses to reach the API and is
built into the client code, so changing it needs a rebuild.

## Documentation

- [docs/README.md](docs/README.md) — structure, features, data flow, API client
- [docs/I18N.md](docs/I18N.md) — routing, translations, adding a language

Users see the in-app help page at `/en/help` or `/pl/help`.
