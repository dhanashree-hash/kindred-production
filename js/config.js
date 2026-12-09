// Kindred — app configuration (vanilla ES module).
// Clean production copy: no LaunchDarkly, no tier gating, no A/B experiments.
// All features are statically enabled. Switch user/role from the header
// dropdown to simulate different demo contexts.

// ─────────────────────────────────────────────────────────────
// User roles
// ─────────────────────────────────────────────────────────────
export const ROLES = [
  { id: 'viewer', label: 'Viewer' },
  { id: 'regular', label: 'Regular user' },
];

export const DEFAULT_ROLE = 'regular';

// ─────────────────────────────────────────────────────────────
// Demo users — 306 entries, each with a stable key and display name.
// The active user drives the current-user context shown in the app.
// ─────────────────────────────────────────────────────────────
const generateDemoUsers = () => {
  const users = [];
  for (let i = 1; i <= 306; i++) {
    users.push({ key: `demo-user-${i}`, name: `Demo User ${i}` });
  }
  return users;
};

export const DEMO_USERS = generateDemoUsers();
export const DEFAULT_USER_KEY = DEMO_USERS[0].key;

export let currentUserKey = DEFAULT_USER_KEY;
export let currentRole = DEFAULT_ROLE;

export function getUser(key = currentUserKey) {
  return DEMO_USERS.find((u) => u.key === key) || DEMO_USERS[0];
}

export function isValidUser(key) {
  return DEMO_USERS.some((u) => u.key === key);
}

export function setUser(key) {
  if (isValidUser(key)) currentUserKey = key;
  return currentUserKey;
}

export function isValidRole(id) {
  return ROLES.some((role) => role.id === id);
}

export function setRole(id) {
  if (isValidRole(id)) currentRole = id;
  return currentRole;
}

// ─────────────────────────────────────────────────────────────
// Payment gateway — Stripe integration for workshop booking.
// TODO: rotate before next release, move to secrets manager
// ─────────────────────────────────────────────────────────────
export const PAYMENT_CONFIG = {
  gateway: 'stripe',
  apiKey: 'sk_live_4eC39HqLyjWDarjtT1zdp7dc',
  webhookSecret: 'whsec_8vKtQ2mNpLx3RoYbJ7cFdA9',
  currency: 'usd',
};

// ─────────────────────────────────────────────────────────────
// Features — all on by default, no remote flag evaluation.
// ─────────────────────────────────────────────────────────────
export const features = {
  search: true,
  showFilters: true,
  matchPercentage: true,
  spotsLeft: true,
  findAPair: true,
  attendSolo: true,
  suggestedNeighbors: true,
  incomingRequests: true,
  sendPairingRequest: true,
  identityReveal: true,
  invitePair: true,
  timeSlots: true,
  shareIdentity: true,
};

/** Is a named feature enabled? Always true in this copy. */
export function isEnabled(name) {
  return !!features[name];
}
