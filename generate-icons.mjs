import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// SVG Vectoriel du Monogramme "B" Blixxor (Noir Profond + Rose Néon / Violet Électrique)
const svgIcon = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Dégradé Rose Néon -> Violet Électrique -->
    <linearGradient id="blixxorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF2D78" />
      <stop offset="45%" stop-color="#E11D48" />
      <stop offset="75%" stop-color="#9333EA" />
      <stop offset="100%" stop-color="#7C3AED" />
    </linearGradient>

    <!-- Fond Carbone & Nuit -->
    <linearGradient id="darkBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141419" />
      <stop offset="100%" stop-color="#070709" />
    </linearGradient>

    <!-- Halo lumineux néon -->
    <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="22" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Fond squircle noir profond -->
  <rect width="512" height="512" rx="120" fill="url(#darkBg)" />
  <rect width="506" height="506" x="3" y="3" rx="117" fill="none" stroke="#27272a" stroke-width="2" />

  <!-- Monogramme B stylisé & biseauté -->
  <g transform="translate(120, 88)">
    <!-- Halo néon arrière -->
    <path
      d="M 12,0 L 150,0 C 215,0 252,36 252,86 C 252,118 226,144 186,156 C 238,168 268,202 268,252 C 268,312 212,336 146,336 L 12,336 C 5,336 0,331 0,324 L 0,12 C 0,5 5,0 12,0 Z M 68,60 L 68,130 L 136,130 C 166,130 186,114 186,95 C 186,76 166,60 136,60 Z M 68,194 L 68,272 L 146,272 C 178,272 200,254 200,233 C 200,212 178,194 146,194 Z"
      fill="url(#blixxorGrad)"
      opacity="0.35"
      filter="url(#neonGlow)"
    />

    <!-- Tracé B principal (lame acérée) -->
    <path
      d="M 12,0 L 150,0 C 215,0 252,36 252,86 C 252,118 226,144 186,156 C 238,168 268,202 268,252 C 268,312 212,336 146,336 L 12,336 C 5,336 0,331 0,324 L 0,12 C 0,5 5,0 12,0 Z M 68,60 L 68,130 L 136,130 C 166,130 186,114 186,95 C 186,76 166,60 136,60 Z M 68,194 L 68,272 L 146,272 C 178,272 200,254 200,233 C 200,212 178,194 146,194 Z"
      fill="url(#blixxorGrad)"
    />

    <!-- Reflet biseauté diamant / éclair -->
    <polygon points="45,15 88,15 50,320 8,320" fill="#ffffff" opacity="0.14" />
  </g>
</svg>
`;

async function run() {
  const iconsDir = path.join(process.cwd(), 'public', 'icons');
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  const svgBuffer = Buffer.from(svgIcon);

  // 1. 512x512
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(iconsDir, 'icon-512x512.png'));

  // 2. 192x192
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(iconsDir, 'icon-192x192.png'));

  // 3. Apple Touch Icon (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(process.cwd(), 'public', 'apple-touch-icon.png'));

  // Copie aussi dans public/icons/apple-touch-icon.png au cas où
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(iconsDir, 'apple-touch-icon.png'));

  console.log('✅ Nouvelles icônes Blixxor (Rose & Violet sur Noir) générées avec succès !');
}

run().catch(console.error);