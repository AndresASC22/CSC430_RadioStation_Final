
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { validateHost } = require('../hosts');

// Test 1: Accept a valid host profile.
test('accepts a host profile', () => {
  const host = validateHost({
    name: '  Sam  Rivera ',
    role: 'DJ',
    bio: 'Evening broadcasts',
    imageUrl: ''
  });

  assert.equal(host.name, 'Sam Rivera');
  assert.equal(host.role, 'DJ');
});

// Test 2: Allow optional fields to be empty.
test('allows a blank bio and role with default role', () => {
  const host = validateHost({
    name: 'Alex Rivera'
  });

  assert.equal(host.role, 'Waveform Radio host');
  assert.equal(host.bio, '');
});

// Test 3: Reject unsafe image URL formats.
test('rejects an invalid image URL scheme', () => {
  assert.throws(() => {
    validateHost({
      name: 'Alex Rivera',
      imageUrl: 'javascript:alert(1)'
    });
  }, /HTTPS/);
});

// Test 4: Reject biographies that are too long.
test('rejects overly long bio', () => {
  assert.throws(() => {
    validateHost({
      name: 'Alex Rivera',
      bio: 'x'.repeat(2001)
    });
  }, /bio/);
});
