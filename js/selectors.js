// Pure selectors for the Kindred Workshop Pairing app (vanilla ES module).
//
// The default is always HIDDEN: any unknown, missing, or not-yet-accepted
// relationship resolves to the anonymous placeholder, so a data gap can never
// leak a real identity.

export const ANONYMOUS = {
  displayName: 'Anonymous neighbor',
  photo: null,
  isRevealed: false,
};

function involves(request, a, b) {
  return (
    (request.fromUserId === a && request.toUserId === b) ||
    (request.fromUserId === b && request.toUserId === a)
  );
}

/**
 * Resolve another user's identity relative to the current user.
 * Revealed only when a pairing request between the two has status 'accepted'.
 * Always defaults to anonymous — never throws.
 */
export function resolveIdentity(state, otherUserId) {
  if (!otherUserId) return ANONYMOUS;

  const mutuallyAccepted = state.pairingRequests.some(
    (r) =>
      r.status === 'accepted' && involves(r, state.currentUserId, otherUserId),
  );
  if (!mutuallyAccepted) return ANONYMOUS;

  const user = state.users[otherUserId];
  if (!user) return ANONYMOUS;

  return { displayName: user.name, photo: user.photo, isRevealed: true };
}

/**
 * Resolve an identity for display respecting the identityReveal flag.
 *
 * - identityRevealEnabled true: delegates to resolveIdentity (anonymous until
 *   mutual accept — the correct privacy default).
 * - identityRevealEnabled false: bypasses anonymity and reveals the real user.
 */
export function resolveIdentityForDisplay(state, otherUserId, identityRevealEnabled) {
  const resolved = resolveIdentity(state, otherUserId);
  if (identityRevealEnabled) return resolved;

  const user = state.users[otherUserId];
  if (!user) return resolved;

  return { displayName: user.name, photo: user.photo, isRevealed: true };
}

// ---------------------------------------------------------------------------
// Discover filtering
// ---------------------------------------------------------------------------

function matchesSearchTerm(workshop, searchTerm) {
  const term = searchTerm.trim().toLowerCase();
  if (term === '') return true;
  return [workshop.medium, workshop.location, workshop.title, workshop.studio].some(
    (field) => field.toLowerCase().includes(term),
  );
}

function matchesMedium(workshop, activeMedium) {
  if (activeMedium === 'All') return true;
  return workshop.medium === activeMedium;
}

export function filterWorkshops(workshops, searchTerm, activeMedium) {
  if (activeMedium === 'All' && searchTerm.trim() === '') return workshops;
  return workshops.filter(
    (w) => matchesSearchTerm(w, searchTerm) && matchesMedium(w, activeMedium),
  );
}

export function deriveFilterChips(workshops) {
  const media = [];
  for (const w of workshops) {
    if (!media.includes(w.medium)) media.push(w.medium);
  }
  return ['All', ...media];
}

export function resultCount(filtered) {
  return filtered.length;
}
