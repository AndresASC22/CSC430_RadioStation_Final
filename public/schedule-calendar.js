'use strict';
/* Weekly, recurring station demo schedule. No real dated bookings. */
(() => {
  const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const byId = id => document.getElementById(id);
  const root = byId('scheduleCalendar');
  if (!root) return;

  const grid = byId('calendarGrid');
  const dayPicker = byId('calendarDayPicker');
  const period = byId('calendarPeriod');
  const count = byId('calendarCount');
  const status = byId('calendarStatus');
  const modeButton = byId('calendarMode');
  const today = new Date();
  today.setHours(12, 0, 0, 0); // Avoid midnight DST transitions when calculating dates.
  const monday = startOfWeek(today);
  let weekOffset = 0;
  let selectedDay = (today.getDay() + 6) % 7;
  let compactMode = matchMedia('(max-width: 760px)').matches;
  let shows = [];
  let loaded = false;

  function startOfWeek(date) {
    const d = new Date(date);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function atDay(index) {
    const d = new Date(monday);
    d.setDate(d.getDate() + weekOffset * 7 + index);
    return d;
  }
  const dateLabel = date => new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric'}).format(date);
  const timeLabel = value => {
    if (!/^\d{2}:\d{2}$/.test(value || '')) return String(value || '');
    const [hour, minute] = value.split(':').map(Number);
    const h = hour % 12 || 12;
    return `${h}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  };
  function dayIndices(value) {
    if (typeof value !== 'string') return [];
    const cleaned = value.trim().replace(/[–—]/g, '-');
    const exact = DAY_NAMES.findIndex(x => x.toLowerCase() === cleaned.toLowerCase());
    if (exact >= 0) return [exact];
    const parts = cleaned.split(/\s*-\s*/);
    if (parts.length === 2) {
      const a = DAY_NAMES.findIndex(x => x.toLowerCase() === parts[0].trim().toLowerCase());
      const b = DAY_NAMES.findIndex(x => x.toLowerCase() === parts[1].trim().toLowerCase());
      if (a >= 0 && b >= a) return Array.from({length:b-a+1},(_,i)=>a+i);
    }
    return [];
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function createEntry(show) {
    const card = element('article', 'calendar-event');
    const time = element('p', 'calendar-event-time', `${timeLabel(show.start)} – ${timeLabel(show.end)}`);
    const title = element('h3', 'calendar-event-title', show.title);
    const host = element('p', 'calendar-event-host', `With ${show.host}`);
    card.append(time, title, host);
    if (show.genre) card.append(element('p', 'calendar-event-genre', show.genre));
    return card;
  }
  function render() {
    const last = atDay(6);
    period.textContent = `${dateLabel(atDay(0))} – ${dateLabel(last)}, ${last.getFullYear()}`;
    grid.replaceChildren();
    dayPicker.replaceChildren();

    for (let i = 0; i < 7; i++) {
      const button = element('button', `calendar-day-button${selectedDay === i ? ' is-selected' : ''}`, `${DAY_NAMES[i].slice(0,3)} ${atDay(i).getDate()}`);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(selectedDay === i));
      button.addEventListener('click', () => {selectedDay = i; render();});
      dayPicker.append(button);
    }

    let total = 0;
    DAY_NAMES.forEach((dayName, i) => {
      const column = element('section', `calendar-day${compactMode && i !== selectedDay ? ' is-hidden' : ''}`);
      column.setAttribute('aria-label', `${dayName}, ${dateLabel(atDay(i))}`);
      const header = element('div', 'calendar-day-heading');
      const weekday = element('strong', '', dayName);
      const date = element('span', 'calendar-day-date', dateLabel(atDay(i)));
      header.append(weekday, date);
      column.append(header);
      const entries = shows.filter(s => dayIndices(s.day).includes(i))
        .sort((a,b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
      total += entries.length;
      if (entries.length === 0) column.append(element('p', 'calendar-empty', 'No shows scheduled'));
      entries.forEach(s => column.append(createEntry(s)));
      grid.append(column);
    });
    count.textContent = loaded ? `${total} weekly broadcast${total === 1 ? '' : 's'}` : '';
    status.textContent = loaded ? 'Repeats weekly · Illustrative station schedule' : 'Loading broadcast schedule…';
    modeButton.textContent = compactMode ? 'Show full week' : 'Focus on one day';
    modeButton.setAttribute('aria-pressed', String(compactMode));
    root.classList.toggle('calendar-focused', compactMode);
  }
  const prev = byId('calendarPrev');
  const next = byId('calendarNext');
  const reset = byId('calendarToday');
  prev.addEventListener('click', () => {weekOffset--; render();});
  next.addEventListener('click', () => {weekOffset++; render();});
  reset.addEventListener('click', () => {weekOffset = 0; selectedDay = (today.getDay()+6)%7; render();});
  modeButton.addEventListener('click', () => {compactMode = !compactMode; render();});
  function receive(items) {
    shows = Array.isArray(items) ? items.filter(s => s && typeof s.title === 'string' && typeof s.start === 'string' && typeof s.end === 'string' && typeof s.host === 'string') : [];
    loaded = true;
    render();
  }
  window.addEventListener('waveform:schedule-loaded', event => receive(event.detail));
  window.addEventListener('waveform:schedule-error', () => {loaded = false; status.textContent = 'Schedule unavailable. Please refresh to try again.';});
  // In case app.js fetched the schedule before this script initialized.
  if (Array.isArray(window.WaveformScheduleShows)) receive(window.WaveformScheduleShows);
  else render();
})();
