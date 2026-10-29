import { reducer } from '../store.js';

// ─────────────────────────────────────────────────────────────────────────────
// Test fixtures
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

const TIME_SLOTS = [
  { id: 'slot-1', label: 'Morning', time: '10:00 AM' },
  { id: 'slot-2', label: 'Afternoon', time: '2:00 PM' },
  { id: 'slot-3', label: 'Evening', time: '6:00 PM' },
];

const BASE_STATE = {
  currentUserId: 'user-1',
  users: { 'user-1': { name: 'Demo User 1', photo: null } },
  workshops: WORKSHOPS,
  neighbors: [],
  pairingRequests: [],
  interestedList: [],
  pairingWorkshopId: null,
  activeScreen: 'schedule',
  scheduling: {
    workshopId: 'ws-001',
    attendanceMode: 'solo',
    selectedDate: '2026-11-15',
    selectedSlot: 'slot-1',
    validationMessage: null,
    confirmed: false,
  },
  workshopPass: null,
  searchTerm: '',
  activeMedium: 'All',
};

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM_SCHEDULE — success path
// ─────────────────────────────────────────────────────────────────────────────

describe('CONFIRM_SCHEDULE — success path', () => {
  const action = { type: 'CONFIRM_SCHEDULE' };

  test('navigates to confirmation when both date and slot are selected', () => {
    const next = reducer(BASE_STATE, action, TIME_SLOTS);
    expect(next.activeScreen).toBe('confirmation');
  });

  test('creates a workshop pass with the selected date and time', () => {
    const next = reducer(BASE_STATE, action, TIME_SLOTS);
    expect(next.workshopPass).not.toBeNull();
    expect(next.workshopPass.date).toBe('2026-11-15');
    expect(next.workshopPass.time).toBe('10:00 AM');
  });

  test('workshop pass contains correct workshop details', () => {
    const next = reducer(BASE_STATE, action, TIME_SLOTS);
    expect(next.workshopPass.title).toBe('Wheel Throwing Basics');
    expect(next.workshopPass.studio).toBe('Clay Space SF');
    expect(next.workshopPass.location).toBe('Mission District');
    expect(next.workshopPass.attendanceMode).toBe('solo');
    expect(next.workshopPass.identityShared).toBe(false);
  });

  test('marks scheduling as confirmed', () => {
    const next = reducer(BASE_STATE, action, TIME_SLOTS);
    expect(next.scheduling.confirmed).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM_SCHEDULE — edge cases
// ─────────────────────────────────────────────────────────────────────────────

describe('CONFIRM_SCHEDULE — edge cases', () => {
  const action = { type: 'CONFIRM_SCHEDULE' };

  test('is a no-op when there is no active scheduling session', () => {
    const state = { ...BASE_STATE, scheduling: null };
    const next = reducer(state, action, TIME_SLOTS);
    expect(next).toBe(state);
  });

  test('never mutates the original state object', () => {
    const frozen = Object.freeze({
      ...BASE_STATE,
      scheduling: Object.freeze({ ...BASE_STATE.scheduling }),
    });
    expect(() => reducer(frozen, action, TIME_SLOTS)).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// NAVIGATE — input validation
// ─────────────────────────────────────────────────────────────────────────────

describe('NAVIGATE', () => {
  const discoverState = { ...BASE_STATE, activeScreen: 'discover' };

  test('transitions to a valid screen', () => {
    const next = reducer(discoverState, { type: 'NAVIGATE', screen: 'pairs' });
    expect(next.activeScreen).toBe('pairs');
  });

  test('ignores an unrecognised screen name', () => {
    const next = reducer(discoverState, { type: 'NAVIGATE', screen: 'admin_dashboard' });
    expect(next.activeScreen).toBe('discover');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ACCEPT_REVEAL — authorisation guard
// ─────────────────────────────────────────────────────────────────────────────

describe('ACCEPT_REVEAL', () => {
  const stateWithRequest = {
    ...BASE_STATE,
    activeScreen: 'pairs',
    pairingRequests: [
      { id: 'req-1', workshopId: 'ws-001', fromUserId: 'user-2', toUserId: 'user-1', status: 'incoming' },
    ],
  };

  test('accepts an incoming request addressed to the current user', () => {
    const next = reducer(stateWithRequest, { type: 'ACCEPT_REVEAL', requestId: 'req-1' });
    expect(next.pairingRequests[0].status).toBe('accepted');
  });

  test('ignores an accept attempt from the sender (not the recipient)', () => {
    const senderState = { ...stateWithRequest, currentUserId: 'user-2' };
    const next = reducer(senderState, { type: 'ACCEPT_REVEAL', requestId: 'req-1' });
    expect(next.pairingRequests[0].status).toBe('incoming');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SEND_REQUEST — deduplication
// ─────────────────────────────────────────────────────────────────────────────

describe('SEND_REQUEST — deduplication', () => {
  const stateWithNeighbor = {
    ...BASE_STATE,
    neighbors: [{ id: 'n-1', userId: 'user-2', sharedWorkshopIds: ['ws-001'] }],
    pairingRequests: [],
  };

  test('adds a new pairing request', () => {
    const next = reducer(stateWithNeighbor, { type: 'SEND_REQUEST', neighborId: 'n-1' });
    expect(next.pairingRequests).toHaveLength(1);
    expect(next.pairingRequests[0].status).toBe('outgoing');
  });

  test('does not create a duplicate outgoing request', () => {
    const first = reducer(stateWithNeighbor, { type: 'SEND_REQUEST', neighborId: 'n-1' });
    const second = reducer(first, { type: 'SEND_REQUEST', neighborId: 'n-1' });
    expect(second.pairingRequests).toHaveLength(1);
  });
});
