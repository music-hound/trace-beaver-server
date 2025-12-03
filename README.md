# Trace Beaver Server

Node.js + Express service that receives raster uploads and returns vectorized SVG using Potrace.

## Prerequisites

- Node.js 18+

## Installation

```bash
cd server
npm install
```

## Development

```bash
npm run dev
```

Server runs on http://localhost:3000.

## Testing with curl

```bash
curl -X POST http://localhost:3000/trace \
  -H "Content-Type: multipart/form-data" \
  -F "file=@/path/to/logo.png" \
  -o output.svg
```

If conversion succeeds, SVG is saved to `output.svg`.

### Color tracing

By default the server posterizes uploads into multiple color layers using Potrace. Tune via env vars:

- `TRACE_COLOR_STEPS` — number of color bands (default 4, max 8)
- `TRACE_BACKGROUND` — hex color for the SVG background (default transparent)
