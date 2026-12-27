# ResizePhoto — Google Play Store Listing & APK Kit

Ready-to-paste copy, assets, and technical checklist for publishing **ResizePhoto** via [PWABuilder](https://www.pwabuilder.com/) → Google Play Console.

---

## 1. Store Listing Copy (Ready to Paste)

### App Name *(29 / 30 characters)*
```
ResizePhoto: AI Photo Resizer
```

### Short Description *(77 / 80 characters)*
```
Resize, compress to KB, HEIC to JPG & remove backgrounds. Free, no watermark.
```

### Full Description
```
ResizePhoto is a fast, free, privacy-first photo, document, and video studio that works right on your device — with zero watermarks and no forced sign-up.

Whether you need a photo compressed to 20 KB, 50 KB, or 100 KB for an online form, an iPhone HEIC photo converted to JPG, a clean background cutout, or a quick PDF scan, ResizePhoto puts every essential tool in one clean app.

KEY FEATURES
• Photo Resizer & Exact KB Compressor — Set pixel dimensions, aspect ratios, print sheets (4×6 & A4), and target file sizes in JPG, PNG, WEBP, and AVIF.
• Universal HEIC to JPG Converter — Open iPhone/iPad HEIC & HEIF photos directly on Android, Windows, or the web without uploading private images to a conversion server.
• On-Device AI Background Remover — Cut out backgrounds locally using a cached browser segmentation model and add solid studio colors, gradients, or portrait blur.
• Exam & Passport Photo Starter Studio — Editable starter templates for common exam photos, signatures, and passport layouts. (Always verify the latest official notification before submitting any application.)
• Doc Scanner & Photo to PDF — Scan documents with Magic Color / Crisp B&W filters, reorder pages, and export clean multi-page PDFs.
• Batch ZIP Processor — Resize and rename up to 100 photos at once (including HEIC) and download as a single ZIP archive.
• Creator Tools & Video Editor — Collage maker, meme maker, spot cleanup brush, animated reel export, and a multi-track browser video editor with filters and captions.
• AI Command Bar (English & Hinglish) — Type quick commands like "Resize photo to 50kb for SSC" to jump straight to the right settings.

PRIVACY & TRANSPARENCY
• Core photo resizing, compression, cropping, HEIC conversion, PDF export, and editing run locally in memory on your device — never uploaded to ResizePhoto servers.
• Optional live AI commands are routed through a protected server proxy (API keys stay on the server). Preview thumbnails are only included if you explicitly enable Vision mode.
• No watermarks on exported files.

Note: Government exam and passport presets are editable convenience starting points only and are not officially endorsed by any agency or examination board. Always confirm dimensions, file format, background color, and KB limits against the latest official instructions.
```

---

## 2. Store Metadata & URLs

| Field | Value |
|---|---|
| **Website / App URL** | `https://resizephoto-app.vercel.app` |
| **Download / Install Page** | `https://resizephoto-app.vercel.app/download` |
| **Privacy Policy URL** | `https://resizephoto-app.vercel.app/privacy-policy` |
| **Terms of Use URL** | `https://resizephoto-app.vercel.app/terms` |
| **Support Email** | `rht.kr16@gmail.com` |
| **Package ID (Verified from AAB)** | `app.vercel.resizephoto_app.twa` |
| **Category** | Photography (or Tools) |
| **Pricing** | Free |
| **512×512 App Icon** | `public/icons/icon-512.png` (ready) |
| **1024×500 Feature Graphic** | `store-assets/feature-graphic-1024x500.png` (ready) |

---

## 3. Data Safety Guidance (Play Console)

- Core image/video editing happens **on-device** (not collected/uploaded by ResizePhoto).
- Optional AI Command Bar sends the user's text prompt (and an optional compact thumbnail **only** when Vision mode is turned on) to `/api/ai-command` → Google Gemini API to return editing instructions.
- Hosting (Vercel) may log minimal technical metadata (IP/timestamp) for security and reliability.
- Disclose advertising/cookies accurately if you later enable Google AdSense.

---

## 4. Digital Asset Links (`assetlinks.json`) — Next Step

To remove the browser address bar inside the Android Play Store / APK app (true full-screen mode):

1. Open **https://www.pwabuilder.com/** → enter **`https://resizephoto-app.vercel.app`** → **Package for stores → Android → Generate Package**.
2. Open the downloaded ZIP and find **`assetlinks.json`** (or the **SHA-256 certificate fingerprint**).
   - **NEVER share `signing.keystore` or its password** — keep a private backup for future updates!
3. Share your **Package ID** + **SHA-256 fingerprint** (public values). We will save them to **`public/.well-known/assetlinks.json`** and push to GitHub so Vercel serves it at:
   `https://resizephoto-app.vercel.app/.well-known/assetlinks.json`

Template (do **not** deploy with placeholder values):
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "app.vercel.resizephoto_app.twa",
      "sha256_cert_fingerprints": [
        "YOUR_REAL_SHA256_FINGERPRINT_FROM_PWABUILDER_OR_PLAY_CONSOLE"
      ]
    }
  }
]
```

*(Note: After uploading to Google Play Console, if you use **Play App Signing**, also add the SHA-256 fingerprint from **Play Console → Setup → App signing** so the Play Store-signed build also opens full-screen!)*
