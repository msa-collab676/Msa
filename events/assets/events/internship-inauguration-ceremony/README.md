# Media Assets — Internship Inauguration Ceremony

## Folder Structure
```text
assets/events/internship-inauguration-ceremony/
  cover.jpeg          # Recommended: 16:9 / ~1600x900, compressed JPEG/WebP
  photos/             # Event gallery photos (max ~2000px wide, compressed JPEG/WebP)
  videos/             # Self-hosted MP4 (H.264 + AAC, -movflags +faststart) or WebM
  README.md
```

## Accepted Formats & Recommendations
- **Cover image**: `.jpg`, `.jpeg`, or `.webp` (~1600×900, < 400 KB).
- **Photos**: `.jpg`, `.jpeg`, or `.webp` (max 2000px wide, < 500 KB each).
- **Videos**: `.mp4` (H.264 video, AAC audio, `+faststart` moov atom for instant streaming) and/or `.webm`.

## Naming Convention
- Cover: `cover.jpeg` (or `cover.webp`)
- Photos: `photo-01.jpeg`, `photo-02.jpeg`, ...
- Videos: `inauguration-ceremony.mp4` (or descriptive kebab-case)

## How to Add & Register New Media
1. Place the image/video file into `photos/` or `videos/` inside this folder.
2. Open `data/events.json` and locate the `"id": "internship-inauguration-ceremony"` object.
3. Add the relative path to the `"photos"` array (e.g. `"assets/events/internship-inauguration-ceremony/photos/photo-10.jpeg"`) or add an object `{ "src": "assets/events/internship-inauguration-ceremony/videos/clip-2.mp4", "poster": "" }` to `"videos"`.
4. Reload the page over HTTP to verify the new media appears in the gallery.
