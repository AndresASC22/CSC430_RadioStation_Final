'use strict';

(() => {
  const select = document.getElementById('stationSelect');
  const iframe = document.getElementById('stationFrame');
  const title = document.getElementById('selectedStationName');
  const genre = document.getElementById('selectedStationGenre');
  const status = document.getElementById('streamStatus');
  const note = document.getElementById('streamNote');
  const openStation = document.getElementById('openStation');
  if (![select, iframe, title, genre, status, note, openStation].every(Boolean)) return;

  // iHeartRadio supports sharing live-station players as iframes.
  // Add more stations here using the provider's official embed URLs.
  const stations = Object.freeze({
    lite1067: {
      label: '106.7 Lite FM',
      genre: 'Adult contemporary · New York',
      page: 'https://www.iheart.com/live/1067-lite-fm-1477/',
    },
    z100: {
      label: 'Z100',
      genre: 'Top 40 / pop · New York',
      page: 'https://www.iheart.com/live/z100-1469/',
    },
  });

  const key = 'waveform-selected-station';
  const getTheme = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const embedURL = (station) => `${station.page}?embed=true&theme=${getTheme()}`;
  let activeStation = null;
  let activeTheme = null;

  function render(id, force = false) {
    const station = stations[id] || stations.lite1067;
    const nextId = Object.hasOwn(stations, id) ? id : 'lite1067';
    const theme = getTheme();
    if (!force && activeStation === nextId && activeTheme === theme) return;

    const changedStation = activeStation !== null && activeStation !== nextId;
    activeStation = nextId;
    activeTheme = theme;
    select.value = nextId;
    title.textContent = station.label;
    genre.textContent = station.genre;
    iframe.title = `${station.label} live radio player from iHeartRadio`;
    iframe.src = embedURL(station);
    openStation.href = station.page;
    openStation.textContent = `Open ${station.label} on iHeart`;
    status.textContent = changedStation
      ? `Switched to ${station.label}. Press Play in the player to listen.`
      : `Live radio player provided by iHeartRadio. Press Play to listen.`;
    note.textContent = `${station.label} is an external broadcast provided by iHeartRadio. Waveform Radio's demo schedule is separate and does not change with the selected station.`;
  }

  select.addEventListener('change', () => {
    const id = select.value;
    try { localStorage.setItem(key, id); } catch { /* storage blocked */ }
    render(id);
  });

  let initial = 'lite1067';
  try {
    const saved = localStorage.getItem(key);
    if (saved && Object.hasOwn(stations, saved)) initial = saved;
  } catch { /* storage blocked */ }
  render(initial);

  // The previously added theme.js sets data-theme on the root HTML element.
  // Keep the iHeart embed styled to match it, even if changed after load.
  const observer = new MutationObserver(() => {
    if (activeTheme !== getTheme()) render(activeStation);
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Follow OS theme when the site uses automatic mode without theme.js.
  if (!document.documentElement.hasAttribute('data-theme')) {
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => render(activeStation);
    preference.addEventListener?.('change', onChange);
  }
})();
