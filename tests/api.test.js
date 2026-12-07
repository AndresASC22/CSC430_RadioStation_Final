
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { handle } = require('../server');
const db = require('../db');

let server;
let base;

// Start a temporary HTTP server for the API tests.
test.before(async () => {
  server = http.createServer(handle);

  await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
  });

  base = `http://127.0.0.1:${server.address().port}`;
});

// Clean up resources after all tests finish.
test.after(async () => {
  console.log('Closing HTTP test server...');

  if (server) {
    server.closeAllConnections();

    await new Promise((resolve, reject) => {
      server.close(error => {
        if (error) reject(error);
        else resolve();
      });
    });
  }

  console.log('HTTP server closed.');

  console.log('Closing MySQL connection pool...');
  await db.end();
  console.log('MySQL connection pool closed.');
});

// Test 1: Homepage loads.
test('homepage loads', async () => {
  const response = await fetch(base);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /Waveform Radio/);
});

// Test 2: Station content is returned.
test('content has schedule, hosts, announcements', async () => {
  const response = await fetch(base + '/api/content');
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(data.shows));

  // The schedule is database-driven, so don't hardcode
  // the expected number of shows.
  for (const show of data.shows) {
    assert.equal(typeof show.title, 'string');
    assert.equal(typeof show.host, 'string');
    assert.equal(typeof show.day, 'string');
    assert.equal(typeof show.start, 'string');
    assert.equal(typeof show.end, 'string');
  }

  assert.ok(Array.isArray(data.hosts));

  for (const host of data.hosts) {
    assert.equal(typeof host.name, 'string');
    assert.equal(typeof host.role, 'string');
    assert.equal(typeof host.bio, 'string');
  }
  assert.equal(data.announcements.length, 2);
  // Make sure each host only appears once.
  const hostNames = data.hosts.map(host =>
    host.name.trim().toLowerCase()
  );

  assert.equal(
    new Set(hostNames).size,
    hostNames.length,
    'Duplicate host cards detected'
  );
});

// Test 3: Invalid song requests are rejected.
test('invalid request rejected', async () => {
  const response = await fetch(base + '/api/requests', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: 'A',
      email: 'bad',
      message: ''
    })
  });

  assert.equal(response.status, 400);
});

// Test 4: Valid song requests are accepted.
test('valid song request stored', async () => {
  const response = await fetch(base + '/api/requests', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: 'Test User',
      email: 'test@example.org',
      message: 'Please play a song',
      type: 'song request'
    })
  });

  assert.equal(response.status, 201);

  const result = await response.json();
  assert.equal(result.success, true);
});

// Test 5: Unknown routes return HTTP 404.
test('unknown path returns 404', async () => {
  const response = await fetch(base + '/missing');

  assert.equal(response.status, 404);
});
