'use strict';
/* Idempotent, additive installer. Run at project root after copying patch files. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const htmlPath = path.join(root,'public','index.html');
const appPath = path.join(root,'public','app.js');
let html = fs.readFileSync(htmlPath,'utf8');
let app = fs.readFileSync(appPath,'utf8');

const calendarHTML = `      <div id="scheduleCalendar" class="schedule-calendar" aria-label="Weekly broadcast calendar">
        <div class="calendar-toolbar">
          <div id="calendarPeriod" class="calendar-period" aria-live="polite"></div>
          <div class="calendar-toolbar-right">
            <button id="calendarPrev" type="button" class="calendar-button" aria-label="Previous week">← Previous</button>
            <button id="calendarToday" type="button" class="calendar-button">This week</button>
            <button id="calendarNext" type="button" class="calendar-button" aria-label="Next week">Next →</button>
          </div>
        </div>
        <div id="calendarDayPicker" class="calendar-day-picker" role="group" aria-label="Choose day"></div>
        <div class="calendar-subtitle">
          <span id="calendarStatus" role="status" aria-live="polite">Loading schedule…</span>
          <span id="calendarCount"></span>
        </div>
        <button id="calendarMode" type="button" class="calendar-button" aria-pressed="false">Focus on one day</button>
        <div id="calendarGrid" class="calendar-grid" aria-label="Broadcasts by weekday"></div>
      </div>`;

if (!html.includes('id="scheduleCalendar"')) {
  const anchor = '<div id="scheduleList" class="showgrid"></div>';
  if (!html.includes(anchor)) throw new Error('Could not find homepage schedule grid. Please inspect public/index.html.');
  html = html.replace(anchor, calendarHTML);
}
if (!html.includes('href="/schedule-calendar.css"')) {
  html = html.replace('</head>','  <link rel="stylesheet" href="/schedule-calendar.css">\n</head>');
}
if (!html.includes('src="/schedule-calendar.js"')) {
  html = html.replace('</body>','  <script src="/schedule-calendar.js" defer></script>\n</body>');
}

const startMarker = '    // Display radio show schedules.';
const endMarker = '    // Display radio host biographies.';
if (!app.includes('window.WaveformScheduleShows = data.shows;')) {
  const a = app.indexOf(startMarker);
  const b = app.indexOf(endMarker);
  if (a === -1 || b === -1 || b <= a) throw new Error('Could not locate existing schedule rendering in public/app.js.');
  app = app.slice(0,a)+`    // Calendar reads the same MySQL-backed API schedule as before.
    window.WaveformScheduleShows = data.shows;
    window.dispatchEvent(new CustomEvent('waveform:schedule-loaded', {detail: data.shows}));

`+app.slice(b);
}
// The original catch handler assumes scheduleList exists. Update only the element list.
app = app.replace("['scheduleList', 'hostList', 'newsList']", "['hostList', 'newsList']");
if (!app.includes("window.dispatchEvent(new Event('waveform:schedule-error'))")) {
  const needle = "    console.error('Content loading error:', error);";
  if (!app.includes(needle)) throw new Error('Could not find app.js error handler.');
  app = app.replace(needle, needle+"\n    window.dispatchEvent(new Event('waveform:schedule-error'));" );
}
fs.writeFileSync(htmlPath,html);
fs.writeFileSync(appPath,app);
console.log('Installed weekly calendar on homepage. Existing station switcher and admin UI unchanged.');
