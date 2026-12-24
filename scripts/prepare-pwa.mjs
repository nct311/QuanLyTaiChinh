import fs from 'node:fs';
import path from 'node:path';

const BASE_PATH = '/QuanLyTaiChinh';
const distDir = path.resolve(process.cwd(), 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run `npx expo export --platform web` first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Ensure iOS standalone viewport with safe-area-inset support
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

const pwaHeadTags = `
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Sổ Thu Chi" />
  <meta name="theme-color" content="#F2F4F7" />
  <link rel="apple-touch-icon" sizes="180x180" href="${BASE_PATH}/apple-touch-icon.png" />
  <link rel="manifest" href="${BASE_PATH}/manifest.json" />
  <style id="ios-pwa-safe-area">
    html, body {
      background-color: #F2F4F7;
      overscroll-behavior-y: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-touch-callout: none;
    }
    body {
      padding-top: env(safe-area-inset-top);
      padding-bottom: env(safe-area-inset-bottom);
      padding-left: env(safe-area-inset-left);
      padding-right: env(safe-area-inset-right);
      box-sizing: border-box;
    }
  </style>
`;

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `${pwaHeadTags}\n</head>`);
}

const swScript = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('${BASE_PATH}/sw.js', { scope: '${BASE_PATH}/' }).catch(function () {});
      });
    }
  </script>
`;

if (!html.includes('serviceWorker.register')) {
  html = html.replace('</body>', `${swScript}\n</body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');

// Prevent GitHub Pages Jekyll from ignoring _expo directory
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

console.log('PWA metadata, iOS safe-area CSS, Service Worker, and .nojekyll prepared in dist/');
