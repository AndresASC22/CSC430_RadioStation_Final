'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHosts } = require('../hosts');

test('creates a host card when a new show is added', () => {
  const hosts = buildHosts([{ host: 'Sam Rivera', title: 'Late Night Beats' }]);
  assert.equal(hosts.length, 1);
  assert.equal(hosts[0].name, 'Sam Rivera');
  assert.match(hosts[0].bio, /Late Night Beats/);
});

test('does not duplicate hosts across broadcast slots or shows', () => {
  const hosts = buildHosts([
    { host: 'Sam Rivera', title: 'Late Night Beats' },
    { host: ' sam   rivera ', title: 'Late Night Beats' },
    { host: 'SAM RIVERA', title: 'Weekend Session' }
  ]);
  assert.equal(hosts.length, 1);
  assert.match(hosts[0].bio, /Weekend Session/);
});

test('retains existing sample host biographies', () => {
  const hosts = buildHosts([{ host: 'Jordan Lee', title: 'Morning Frequency' }]);
  assert.equal(hosts.length, 1);
  assert.equal(hosts[0].role, 'Morning & weekend host');
});

test('displays only hosts currently assigned to shows', () => {
  assert.deepEqual(buildHosts([]), []);
});
