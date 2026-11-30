# potato-short

Render video Shorts "Kentang Curian" (ladang kentang Parmentier) — tiruan contoh
dari tutorial Dana Milenial "Cara Bikin Animasi Shorts Viral Pakai CLAUDE AI"
(`KruScTmPReg`), dibuat mengikuti langkah-langkah tutorial itu.

- Komposisi: `PotatoShort` (Remotion 4 + Three.js, 1080×1920, 30 fps, 1875 frame = 62,484 dtk)
- VO + musik: `audio/mix.wav` di proyek lokal (tidak ikut di repo ini — mux dilakukan di VM setelah frame dirender)
- Render: GitHub Actions gratis (CPU runner, SwiftShader) via
  `.github/workflows/render-potato.yml` — pola yang terbukti di
  `ludigaming48-tech/perbedaan-saham-vs-kripto` (render-fomo.yml).
  Jalur Colab T4 (`scripts/potato-render-gpu.mjs`) hanya cadangan.

## Cara render

1. Tab **Actions** > **Render PotatoShort chunks** > **Run workflow** > mode `test`
   (30 frame pertama — validasi pipeline).
2. Kalau test lolos, Run workflow > mode `full` (10 job paralel, 1875 frame).
3. Download 10 artifact `potato-p*.zip`, rakit mp4 bisu dengan ffmpeg, mux
   `audio/mix.wav` di VM.

Tidak ada mining / crypto — ini render video biasa (Remotion + Three.js).
