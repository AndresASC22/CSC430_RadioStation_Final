'use strict';
// Installs the shared theme assets onto the three current Waveform Radio pages.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const pages = ['index.html', 'account.html', 'admin.html'];
const early = `<script>try{const t=localStorage.getItem('waveform-theme');document.documentElement.setAttribute('data-theme',t==='dark'||t==='light'?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));}catch{document.documentElement.setAttribute('data-theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}</script>`;
for (const page of pages) {
  const file = path.join(publicDir, page);
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}; run this script from the main project.`);
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('/theme.css')) {
    if (!html.includes('</head>')) throw new Error(`Missing </head> in ${page}`);
    html = html.replace('</head>', `  ${early}\n  <link rel="stylesheet" href="/theme.css">\n</head>`);
  }
  if (!html.includes('/theme.js')) {
    if (!html.includes('</body>')) throw new Error(`Missing </body> in ${page}`);
    html = html.replace('</body>', `  <script src="/theme.js" defer></script>\n</body>`);
  }
  fs.writeFileSync(file, html);
  console.log(`Theme ready: public/${page}`);
}
