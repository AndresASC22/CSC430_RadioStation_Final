'use strict';

// Existing demo biographies are kept for hosts already in the sample schedule.
const KNOWN_HOSTS = new Map([
  ['jordan lee', {
    role: 'Morning & weekend host',
    bio: 'Brings local stories and a lively mix of music to the station.'
  }],
  ['taylor morgan', {
    role: 'Midday host',
    bio: 'Curates upbeat playlists and takes listener requests.'
  }],
  ['casey rivera', {
    role: 'Evening host',
    bio: 'Features independent artists and interviews.'
  }]
]);

// showRows comes from the existing public MySQL schedule response.
// A host appears once even when they present multiple weekly broadcasts.
function buildHosts(showRows) {
  const unique = new Map();
  for (const show of Array.isArray(showRows) ? showRows : []) {
    if (typeof show?.host !== 'string') continue;
    const name = show.host.trim().replace(/\s+/g, ' ');
    if (!name) continue;
    const key = name.toLocaleLowerCase('en');
    if (!unique.has(key)) unique.set(key, { name, showTitles: new Set() });
    if (typeof show.title === 'string' && show.title.trim()) {
      unique.get(key).showTitles.add(show.title.trim());
    }
  }

  return [...unique.entries()]
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB, 'en'))
    .map(([key, item]) => {
      const curated = KNOWN_HOSTS.get(key);
      const titles = [...item.showTitles];
      const role = curated?.role || 'Waveform Radio host';
      const bio = curated?.bio || (titles.length
        ? `Hosts ${new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(titles)} on Waveform Radio.`
        : 'Part of the Waveform Radio team.');
      return { name: item.name, role, bio };
    });
}

module.exports = { buildHosts };
