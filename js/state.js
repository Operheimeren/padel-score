// Tournament state, stored as one JSON object in localStorage

const STATE_KEY = 'padelscore.state';

function loadState() {
    // Returns the stored state, or null if there is none or it cannot be read
    const raw = localStorage.getItem(STATE_KEY);
    if (raw === null) return null;
    try {
        return JSON.parse(raw);
    } catch (e) {
        console.error('Stored state could not be parsed:', e);
        return null;
    }
}

function saveState(state) {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function clearState() {
    localStorage.removeItem(STATE_KEY);
}

function createState(setup, players, startBench) {
    // setup: { format, points, type, courts }
    // startBench: names chosen to sit out the first match (empty: all at random)
    return {
        version: 1,
        setup: setup,
        players: players,
        startBench: startBench || [],
        matches: [],
        current: 0,
        sortKey: 'score'
    };
}

function setupToGameSummary(setup) {
    // The game page still uses the old array form: [format, points, type, courts]
    return [setup.format, setup.points, setup.type, setup.courts];
}

// Last used setup and players, kept separately so a new tournament can start from them
const LAST_SETUP_KEY = 'padelscore.lastSetup';

function loadLastSetup() {
    const raw = localStorage.getItem(LAST_SETUP_KEY);
    if (raw === null) return null;
    try {
        return JSON.parse(raw);
    } catch (e) {
        console.error('Stored last setup could not be parsed:', e);
        return null;
    }
}

function saveLastSetup(setup, players) {
    localStorage.setItem(LAST_SETUP_KEY, JSON.stringify({ setup: setup, players: players }));
}

function clearLastSetup() {
    localStorage.removeItem(LAST_SETUP_KEY);
}
