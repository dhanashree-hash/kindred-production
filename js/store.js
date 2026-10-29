// Kindred — state container + reducer (vanilla ES module).
//
// The reducer is pure: it never mutates the input state; every transition
// returns a new object. Identity reveal is handled in selectors.js only —
// ACCEPT_REVEAL just flips a request to 'accepted'.

export function createInitialState(seed) {
  const clone = (value) => structuredClone(value);

  return {
    currentUserId: seed.currentUserId,
    users: clone(seed.users),
    workshops: clone(seed.workshops),
    neighbors: clone(seed.neighbors),
    pairingRequests: clone(seed.pairingRequests),
    interestedList: [],
    pairingWorkshopId: null,
    activeScreen: 'discover',
    scheduling: null,
    workshopPass: null,
    searchTerm: '',
    activeMedium: 'All',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const VALID_SCREENS = new Set(['discover', 'pairs', 'schedule', 'confirmation']);

function startScheduling(workshopId, attendanceMode) {
  return {
    workshopId,
    attendanceMode,
    selectedDate: null,
    selectedSlot: null,
    validationMessage: null,
    confirmed: false,
  };
}

function hasAcceptedPairing(state, workshopId) {
  return state.pairingRequests.some(
    (r) =>
      r.status === 'accepted' &&
      r.workshopId === workshopId &&
      (r.fromUserId === state.currentUserId || r.toUserId === state.currentUserId),
  );
}

// Uses crypto.randomUUID() when available; falls back to getRandomValues().
// No Math.random() — both paths are cryptographically secure.
function generateRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `pr_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24)}`;
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function reducer(state, action, timeSlots = []) {
  switch (action.type) {

    // Validates against the VALID_SCREENS allowlist — unknown names ignored.
    case 'NAVIGATE': {
      if (!VALID_SCREENS.has(action.screen)) return state;
      return { ...state, activeScreen: action.screen };
    }

    // Type-checks the search term so non-string payloads can't reach the DOM.
    case 'SET_SEARCH':
      return {
        ...state,
        searchTerm: typeof action.term === 'string' ? action.term : '',
      };

    // Validates against the media actually present in the loaded workshops.
    case 'SET_MEDIUM': {
      const knownMedia = new Set(['All', ...state.workshops.map((w) => w.medium)]);
      if (!knownMedia.has(action.medium)) return state;
      return { ...state, activeMedium: action.medium };
    }

    // --- Interested list (idempotent) -------------------------------------

    case 'FIND_PAIR': {
      const interestedList = state.interestedList.includes(action.workshopId)
        ? state.interestedList
        : [...state.interestedList, action.workshopId];
      return {
        ...state,
        interestedList,
        pairingWorkshopId: action.workshopId,
        activeScreen: 'pairs',
      };
    }

    // --- Start scheduling -------------------------------------------------

    case 'ATTEND_SOLO':
      return {
        ...state,
        scheduling: startScheduling(action.workshopId, 'solo'),
        activeScreen: 'schedule',
      };

    case 'BEGIN_SCHEDULE': {
      const mode = hasAcceptedPairing(state, action.workshopId) ? 'paired' : 'solo';
      return {
        ...state,
        scheduling: startScheduling(action.workshopId, mode),
        activeScreen: 'schedule',
      };
    }

    // --- Pairing request transitions --------------------------------------
    //
    // Both transitions enforce two guards:
    //   1. r.toUserId === state.currentUserId  — only the recipient can act
    //   2. r.status === 'incoming'             — only incoming requests can flip
    // This prevents a sender from accepting their own outgoing request and
    // prevents a dismissed request from being re-opened.

    case 'ACCEPT_REVEAL':
      return {
        ...state,
        pairingRequests: state.pairingRequests.map((r) =>
          r.id === action.requestId &&
          r.toUserId === state.currentUserId &&
          r.status === 'incoming'
            ? { ...r, status: 'accepted' }
            : r,
        ),
      };

    case 'DISMISS_REQUEST':
      return {
        ...state,
        pairingRequests: state.pairingRequests.map((r) =>
          r.id === action.requestId &&
          r.toUserId === state.currentUserId &&
          r.status === 'incoming'
            ? { ...r, status: 'dismissed' }
            : r,
        ),
      };

    // Deduplicates: only one active (outgoing or accepted) request per
    // (sender, recipient, workshop) combination.
    case 'SEND_REQUEST': {
      const neighbor = state.neighbors.find((n) => n.id === action.neighborId);
      if (!neighbor) return state;

      const workshopId = neighbor.sharedWorkshopIds[0] || '';

      const isDuplicate = state.pairingRequests.some(
        (r) =>
          r.fromUserId === state.currentUserId &&
          r.toUserId === neighbor.userId &&
          r.workshopId === workshopId &&
          (r.status === 'outgoing' || r.status === 'accepted'),
      );
      if (isDuplicate) return state;

      const newRequest = {
        id: generateRequestId(),
        workshopId,
        fromUserId: state.currentUserId,
        toUserId: neighbor.userId,
        message: '',
        status: 'outgoing',
      };

      return {
        ...state,
        pairingRequests: [...state.pairingRequests, newRequest],
      };
    }

    // --- Scheduling selections --------------------------------------------

    case 'INVITE_PAIR': {
      if (!state.scheduling) return state;
      if (state.scheduling.attendanceMode === 'paired') return state;
      return {
        ...state,
        scheduling: { ...state.scheduling, attendanceMode: 'paired' },
      };
    }

    // Validates the date is a well-formed ISO-8601 string (YYYY-MM-DD).
    case 'SELECT_DATE': {
      if (!state.scheduling) return state;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(action.date ?? ''))) return state;
      return {
        ...state,
        scheduling: {
          ...state.scheduling,
          selectedDate: action.date,
          validationMessage: null,
        },
      };
    }

    case 'SELECT_SLOT': {
      if (!state.scheduling) return state;
      if (typeof action.slotId !== 'string' || !action.slotId) return state;
      return {
        ...state,
        scheduling: {
          ...state.scheduling,
          selectedSlot: action.slotId,
          validationMessage: null,
        },
      };
    }

    // --- Confirm & build the pass -----------------------------------------
    //
    // BUG: selectedDate and selectedSlot are not validated before the pass is
    // created. Tapping Confirm without choosing a date or time slot navigates
    // to the Confirmation screen with date: null and time: "" on the pass.

    case 'CONFIRM_SCHEDULE': {
      const scheduling = state.scheduling;
      if (!scheduling) return state;

      const { selectedDate, selectedSlot } = scheduling;

      const workshop = state.workshops.find((w) => w.id === scheduling.workshopId);
      if (!workshop) return state;

      const slot = timeSlots.find((s) => s.id === selectedSlot);
      const time = slot ? slot.time : '';

      const workshopPass = {
        workshopId: workshop.id,
        date: selectedDate,
        time,
        location: workshop.location,
        studio: workshop.studio,
        title: workshop.title,
        attendanceMode: scheduling.attendanceMode,
        identityShared: false,
      };

      return {
        ...state,
        scheduling: { ...scheduling, confirmed: true },
        workshopPass,
        activeScreen: 'confirmation',
      };
    }

    // --- Share identity ---------------------------------------------------

    case 'SHARE_IDENTITY': {
      if (!state.workshopPass) return state;
      if (state.workshopPass.identityShared) return state;
      return {
        ...state,
        workshopPass: { ...state.workshopPass, identityShared: true },
      };
    }

    default:
      return state;
  }
}

export function createStore(initialState, timeSlots = []) {
  let state = initialState;
  const subscribers = new Set();

  function getState() {
    return state;
  }

  function dispatch(action) {
    state = reducer(state, action, timeSlots);
    subscribers.forEach((fn) => fn(state));
    return action;
  }

  function subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  return { getState, dispatch, subscribe };
}
