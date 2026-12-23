# SurgiLedger — Launch Website & Releases

3D Apple Liquid Glass launch website, documentation, walkthrough video, legal pages, and Android APK releases for **SurgiLedger** (`app.vercel.janushsahni.surgiledger`).

## Contents
- `index.html` — Interactive 3D phone showcase, APK download + SHA-256 copy, lazy-loaded walkthrough video (`media/walkthrough.mp4` + WebVTT captions), features, quick start, and accessible contact form.
- `docs.html` (`/docs`) — Complete user guide, checksum verification, backup workflow, and FAQ.
- `privacy.html` (`/privacy`) — Offline-first Privacy Policy.
- `terms.html` (`/terms`) — Terms of Use & Medical Disclaimer.
- `vercel.json` — Clean URLs, security headers, and immutable media caching.

## Deploy via CLI
```bash
vercel --prod
```

## Publish a New APK Release
```bash
gh release create vX.Y.Z SurgiLedger-vX.Y.Z.apk SurgiLedger-vX.Y.Z.apk.sha256 \
  --title "SurgiLedger vX.Y.Z" \
  --notes "Release notes..."
```
