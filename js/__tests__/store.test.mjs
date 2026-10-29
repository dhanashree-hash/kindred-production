// Kindred — store tests using Node.js built-in test runner (node:test).
// No jest, no babel — zero external test dependencies.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { reducer } from '../store.js';

// ─────────────────────────────────────────────────────────────────────────────
// Fixtures
// ─────────────────────────────────────────────────────────────────────────────

const WORKSHOPS = [
  {
    id: 'ws-001',
    medium: 'Ceramics',
    title: 'Wheel Throwing Basics',
    studio: 'Clay Space SF',
    location: 'Mission District',
    distance: '0.4 miles',
    price: '$65',
    sessionDate: '2026-11-15',
    sessionTime: '10:00 AM',
    spotsLeft: 3,
  },
];

const BASE_STATE = {
  currentUserId: 'user-1',
  users: { 'user-1': { name: 'Demo User 1', photo: null } },
  workshops: WORKSHOPS,
  neighbors: [],
  pairingRequests: [],
  interestedList: [],
  pairingWorkshopId: null,
  activeScreen: 'discover',
  scheduling: null,
  workshopPass: null,
  searchTerm: '',
  activeMedium: 'All',
};

// ─────────────────────────────────────────────────────────────────────────────
// NAVIGATE
// ─────────────────────────────────────────────────────────────────────────────

describe('NAVIGATE', () => {
  test('transitions to a valid screen', () => {
    const next = reducer(BASE_STATE, { type: 'NAVIGATE', screen: 'pairs' });
    assert.strictEqual(next.activeScreen, 'pairs');
  });

  test('ignores an unrecognised screen name', () => {
    const next = reducer(BASE_STATE, { type: 'NAVIGATE', screen: 'admin_dashboard' });
    assert.strictEqual(next.activeScreen, 'discover');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ACCEPT_REVEAL — authorisation guard
// ─────────────────────────────────────────────────────────────────────────────

describe('ACCEPT_REVEAL', () => {
  const stateWithRequest = {
    ...BASE_STATE,
    pairingRequests: [
      { id: 'req-1', workshopId: 'ws-001', fromUserId: 'user-2', toUserId: 'user-1', status: 'incoming' },
    ],
  };

  test('accepts an incoming request addressed to the current user', () => {
    const next = reducer(stateWithRequest, { type: 'ACCEPT_REVEAL', requestId: 'req-1' });
    assert.strictEqual(next.pairingRequests[0].status, 'accepted');
  });

  test('ignores an accept attempt from the sender (not the recipient)', () => {
    const senderState = { ...stateWithRequest, currentUserId: 'user-2' };
    const next = reducer(senderState, { type: 'ACCEPT_REVEAL', requestId: 'req-1' });
    assert.strictEqual(next.pairingRequests[0].status, 'incoming');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SEND_REQUEST — deduplication
// ─────────────────────────────────────────────────────────────────────────────

describe('SEND_REQUEST', () => {
  const stateWithNeighbor = {
    ...BASE_STATE,
    neighbors: [{ id: 'n-1', userId: 'user-2', sharedWorkshopIds: ['ws-001'] }],
  };

  test('adds a new pairing request', () => {
    const next = reducer(stateWithNeighbor, { type: 'SEND_REQUEST', neighborId: 'n-1' });
    assert.strictEqual(next.pairingRequests.length, 1);
    assert.strictEqual(next.pairingRequests[0].status, 'outgoing');
  });

  test('does not create a duplicate outgoing request', () => {
    const first  = reducer(stateWithNeighbor, { type: 'SEND_REQUEST', neighborId: 'n-1' });
    const second = reducer(first,             { type: 'SEND_REQUEST', neighborId: 'n-1' });
    assert.strictEqual(second.pairingRequests.length, 1);
  });
});
