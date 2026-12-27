# ResizePhoto — Production launch checklist

## Build and hosting
- [ ] Install dependencies from the lockfile (`npm ci`) on a clean machine.
- [x] Run `npm run build` and fix every build warning/error that affects the app.
- [x] Deploy the generated `dist/` directory to Vercel/Netlify. (Auto-deploys from `rht-kr/resize-photo` `main` to https://resize-photo-seven.vercel.app)
- [x] Confirm SPA fallback/routing configuration if routes are added later. (`vercel.json` configured with `cleanUrls: true`)
- [ ] Test HTTPS, custom domain, favicon, metadata and social preview cards.

## Image processing
- [ ] Test JPG, PNG, WEBP and AVIF export in Chrome, Safari and Firefox.
- [ ] Test transparent PNG input and transparent output behavior.
- [ ] Test large photos, 25 MB limits, portrait/landscape images and unusual aspect ratios.
- [ ] Verify target-KB behavior: a target can be impossible for some images; show a useful error instead of claiming success.
- [ ] Test crop, rotate, flip, filters, print sheets, bulk ZIP and downloads.
- [ ] Add safeguards for extremely large output dimensions and browser memory exhaustion.

## AI background removal
- [ ] Test first-time model download on slow networks and subsequent cached use.
- [ ] Test WebGPU and WASM fallback on supported desktop/mobile browsers.
- [ ] Confirm model attribution/licence and redistribution terms.
- [ ] Handle offline, blocked model-host, worker and out-of-memory failures.
- [ ] Provide a clear progress indicator and a retry path.

## Government exam presets
- [ ] Verify every preset against the current official exam notification before promoting it.
- [ ] Include exam name, recruitment cycle/year, source URL and date last verified.
- [ ] Do not label a preset “official” or “guaranteed accepted” without authoritative evidence.
- [ ] Include photo and signature rules separately, including background, file type and file-size limits.

## Assistant / AI
- [ ] The current assistant is a local FAQ guide, not a live LLM.
- [x] For generative AI, add a server-side `/api/assistant` endpoint. (Implemented at `/api/ai-command` using `gemini-3.5-flash-lite`)
- [x] Store provider API keys only in server environment variables. (`GEMINI_API_KEY` stored on Vercel Production & Preview)
- [ ] Add rate limits, input length limits, abuse monitoring and safe error handling.
- [ ] Do not send uploaded photos to an AI provider unless the user clearly opts in.
- [ ] Add privacy policy language describing prompts, retention and third-party processing.

## Accessibility, quality and legal
- [ ] Test keyboard-only navigation, visible focus, labels and screen-reader names.
- [ ] Test responsive layouts at mobile, tablet and desktop widths.
- [ ] Add automated tests for image dimension calculations and file-size validation.
- [x] Add Privacy Policy, Terms, Contact and support information. (Published at `/privacy-policy`, `/terms`, `/contact`, and `/about`, plus `/guides`, `robots.txt`, and `sitemap.xml`)
- [ ] Review third-party package/model licences and keep dependencies patched.
- [ ] Add analytics only with an appropriate privacy notice and consent where required.
