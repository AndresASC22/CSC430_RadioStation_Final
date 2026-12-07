'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const target = path.join(root, 'public', 'index.html');
if (!fs.existsSync(target)) throw new Error(`Missing homepage: ${target}`);
let html = fs.readFileSync(target, 'utf8');

const widget = `        <!-- Radio station selector; the station schedule below remains a fictional demo. -->
        <section class="station-switcher" aria-label="Choose live radio station">
          <div class="station-switcher-heading">
            <div class="station-switcher-icon" aria-hidden="true">♫</div>
            <div class="station-switcher-info">
              <strong id="selectedStationName">106.7 Lite FM</strong>
              <p id="selectedStationGenre">Adult contemporary · New York</p>
            </div>
          </div>
          <div class="station-switcher-field">
            <label for="stationSelect">Choose a station</label>
            <select id="stationSelect" name="station">
              <option value="lite1067">106.7 Lite FM — Adult contemporary</option>
              <option value="z100">Z100 — Top 40 / pop</option>
            </select>
          </div>
          <div class="radio-embed">
            <iframe id="stationFrame"
              title="106.7 Lite FM live radio player from iHeartRadio"
              allow="autoplay" width="100%" height="200"
              src="https://www.iheart.com/live/1067-lite-fm-1477/?embed=true"
              loading="eager"></iframe>
          </div>
          <p class="station-status" id="streamStatus" role="status" aria-live="polite">Press Play in the embedded player to listen.</p>
          <a id="openStation" class="station-link" href="https://www.iheart.com/live/1067-lite-fm-1477/" target="_blank" rel="noopener noreferrer">Open 106.7 Lite FM on iHeart</a>
          <p class="streamnote" id="streamNote">This third-party broadcast is separate from the fictional Waveform Radio station and its sample schedule.</p>
        </section>`;

if (!html.includes('id="stationSelect"')) {
  const regex = /<div class="player">[\s\S]*?<p class="streamnote" id="streamNote">[\s\S]*?<\/p>/;
  if (!regex.test(html)) throw new Error('Could not find the original player markup. No changes made.');
  html = html.replace(regex, widget);
}
if (!html.includes('href="/station-player.css"')) {
  html = html.replace('</head>', '  <link rel="stylesheet" href="/station-player.css">\n</head>');
}
if (!html.includes('src="/station-player.js"')) {
  html = html.replace('</body>', '  <script src="/station-player.js" defer></script>\n</body>');
}
fs.writeFileSync(target, html);
console.log('Station switcher installed in public/index.html.');
