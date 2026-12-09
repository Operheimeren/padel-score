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

function createState(setup, players) {
    // setup: { format, points, type, courts }
    return {
        version: 1,
        setup: setup,
        players: players,
        matches: [],
        current: 0,
        sortKey: 'score',
        gen: {}
    };
}

function setupToGameSummary(setup) {
    // The game page still uses the old array form: [format, points, type, courts]
    return [setup.format, setup.points, setup.type, setup.courts];
}
