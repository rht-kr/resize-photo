# ResizePhoto — Neural AI Photo, Video & Document Studio

A modern, installable (PWA), **100% browser-side** AI creative studio built with React 19 + Vite 8. Zero watermarks, zero mandatory server uploads, responsive on mobile, tablet, and desktop — with both **Apple/Figma Pro Dark** and **Airy Pearl Light** themes.

- **Live Website:** https://resizephoto-app.vercel.app
- **GitHub Repository:** https://github.com/rht-kr/resize-photo
- **Guides & Legal Pages:** [Guides](https://resizephoto-app.vercel.app/guides) · [KB Compression](https://resizephoto-app.vercel.app/guide-compress-kb) · [HEIC to JPG](https://resizephoto-app.vercel.app/guide-heic-to-jpg) · [Exam Photo Checklist](https://resizephoto-app.vercel.app/guide-exam-photo-checklist) · [About](https://resizephoto-app.vercel.app/about) · [Contact](https://resizephoto-app.vercel.app/contact) · [Privacy Policy](https://resizephoto-app.vercel.app/privacy-policy) · [Terms](https://resizephoto-app.vercel.app/terms)

## Included Studio Modules

- **Studio Hub (`Home`)**: 3D spatial hero showcase, live drag-the-beam Before/After filter preview, animated AI Command Simulator, Bento Mosaic, and 3-step workflow cards.
- **AI Command Omni-Bar (`⌘K`)**: Natural-language **English + Hinglish** multi-action parser. Optional **Live Gemini Multimodal AI** server proxy (`server/aiHandler.js` + `api/ai-command.js`) keeping `GEMINI_API_KEY` strictly server-side.
- **Photo Studio**: Smart saliency crop + 8-handle manual drag-to-crop box, straighten (`-25°..+25°`), rotate/flip, light/color/hue/vignette/sharpen/denoise/beautify, 8 one-click filters, text watermark overlay, target KB binary-search compression (`JPG / WEBP / PNG / AVIF`), Save + **Copy to Clipboard**, and export history.
- **Clarity & Restore Lab**: `1×/2×/4×` multi-pass resampling, Unsharp Mask, Smart Denoise, **Face Beautify** (YCbCr skin-tone edge-preserving smooth), **Old Photo Restoration** (dust/scratch repair + contrast recovery), **B&W Warm Colorize**, **Auto White Balance**, and **Signature Ink Cleaner**.
- **AI Background Lab**: Real on-device segmentation via `@huggingface/transformers` (`vikasghodke/bg-remover-512`) with live threshold/feather refinement, studio solids/gradients, and **DSLR Portrait Bokeh**.
- **AI Avatars & Headshots**: 6 stylized studio headshot & avatar looks (`Pro Headshot`, `Royal Wedding`, `Cyber Neon`, `Editorial B&W`, `Studio Aurora`, `Classic Film`) with Square / DP Circle / 4:5 Card frames.
- **Video Lab Pro**: CapCut/VN-style multi-track editor with filmstrip thumbnails, Web Audio waveform decoding, **Split (`S`)**, **Freeze Frame**, **Duplicate (`D`)**, **Undo/Redo (`Ctrl+Z` / `Ctrl+Shift+Z`)**, **16 Cinematic LUTs**, **Blur Pad Fit**, Film Grain, Vignette, Cinema Letterbox Bars, Light Leak, Reels Progress Bar, Stickers, **Audio EQ**, **BGM Music Upload**, multiple **timed draggable captions**, logo watermark, estimated file size, ETA progress, Cancel, and **MP4 / WEBM export**.
- **Doc Scanner & Photo → PDF**: Live camera scanner + multi-page photo tray (`HEIC` auto-supported!), **Magic Color / Crisp B&W / Grayscale** scan filters, page reorder/rotate/delete, and a **zero-dependency pure-JS multi-page PDF 1.4 generator**.
- **Creator Tools**: **Collage Maker** (2–4 photo layouts), **Meme Maker** (classic Impact & modern white-bar captions), and **Spot & Watermark Remover** (brush diffusion inpainting).
- **AI Create**: **Photo → Animated Reel Video** (6 camera motions + particles + title + real downloadable video), **Procedural HD Wallpaper Studio**, **Story & Short Drama Script Studio**, and **Browser TTS Voiceover** (`hi-IN` / `en-IN`).
- **Exam & ID Studio + Notice Feed**: Separated categories (**India Exams**, **Passport & ID**, **Signature**, **Print Sheets**), biometric face guide, Name & DOP strip generator, **4×6 & A4 print sheets**, and an **updatable `public/exam-notices.json` directory** (13 Gov & Private notices, searchable, offline-cached, custom `+ Add Notice`, optional `VITE_EXAM_NOTICES_URL`).
- **Batch ZIP Processor**: Up to 100 photos (including iPhone `.HEIC`!) with recipes, naming tokens, total savings banner, and ZIP export.
- **Universal 4-Layer HEIC Converter**: Magic-byte sniff → modern `heic-to` → `heic2any` fallback → PNG retry (lazy-loaded!).
- **PWA Mobile App**: `manifest.webmanifest` + `sw.js` + native bottom tab bar on mobile (`viewport-fit=cover`).

## Project Structure

```text
resize-photo/
├── api/
│   └── ai-command.js          # Vercel serverless proxy for Gemini AI
├── docs/
│   ├── DEPLOYMENT_CHECKLIST.md
│   ├── PLAY_STORE_LISTING.md
│   └── THIRD_PARTY_NOTICES.md
├── public/                    # Static guides, PWA manifest, SW, icons & exam notices
├── server/
│   └── aiHandler.js           # Shared Gemini API handler (dev & serverless)
├── src/
│   ├── components/
│   │   ├── creative/          # AI Create, Creator Tools, Creative Suite, Graphic Design, Doc Scanner, Pro Toolkit
│   │   ├── layout/            # Sidebar, CommandBar, StudioFooter, ErrorBoundary, AdSlot
│   │   ├── photo/             # Enhance, Beauty, Background, Avatar, Exam & Batch studios
│   │   ├── studio/            # StudioHub, LiveShowcase, CompareCanvas, RightInspector, TutorialsModal, AIAssistantChat
│   │   └── video/             # VideoView, MultiTrackTimeline, VideoInspector, VideoPreviewCanvas
│   ├── lib/                   # Image/video processors, AI command parser, HEIC, PDF, presets & i18n
│   ├── workers/               # Background removal & image processing web workers
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── store-assets/              # Play Store feature graphic
├── vercel.json                # Rewrites & security headers
└── vite.config.js             # Vite config + local AI proxy plugin
```

## Documentation

- [Deployment Checklist](docs/DEPLOYMENT_CHECKLIST.md)
- [Play Store Listing](docs/PLAY_STORE_LISTING.md)
- [Third-Party Notices](docs/THIRD_PARTY_NOTICES.md)

## Local Setup

```bash
npm install
npm run dev
```

To enable optional **Live Gemini Multimodal AI** in the Omni-Bar, copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` (never prefix with `VITE_`). Default model: `gemini-3.5-flash-lite` (override via `GEMINI_MODEL`).

## Build & Lint

```bash
npm run lint
npm run build
```

## Important Limitations

1. Exam presets and notices are editable starter guidelines. Always verify the latest official recruitment notification before final upload.
2. Core photo, video, wallpaper, motion reel, and document tools run 100% locally in the browser. Full generative neural image/video synthesis (e.g., Veo/Sora/Flux) and studio neural MP3 TTS require a cloud GPU API backend.
3. AI Background Removal downloads a quantized ~50 MB model on first use and caches it in the browser.
