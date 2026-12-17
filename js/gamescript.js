// GAME PAGE
// Retrieve the tournament state from localStorage
const state = loadState();
if (!state) {
    // No tournament stored: go back to the setup page
    window.location.replace(startPageUrl());
    throw new Error("No tournament state found");
}
if (!isValidState(state)) {
    // Broken or unknown stored data: offer to start over instead of crashing
    if (confirm(t('game.confirmInvalid'))) clearState();
    window.location.replace(startPageUrl());
    throw new Error("Invalid tournament state");
}
// Generator internals from the old random generators are no longer used
delete state.gen;
const players = state.players.slice();
const gameSummary = setupToGameSummary(state.setup);
let hasError = false; // Global error state variable

// Logo link goes to the start page in the current language
document.querySelector('.app-header .brand').href = startPageUrl();


window.addEventListener('load', function() {
    // Runs at page start: create the first match, or continue a stored tournament

    // Limit the score inputs to 0 .. selected number of points
    ["scoreInput1", "scoreInput2", "scoreInput3", "scoreInput4"].forEach(id => {
        const input = document.getElementById(id);
        input.min = 0;
        input.max = gameSummary[1];
    });

    if (state.matches.length === 0) {
        // New tournament: plan the first match and store it
        state.matches.push(createNextMatch());
        state.current = 0;
        saveState(state);
    }

    // Tapping a score field selects its value, so it is easy to type over
    ["scoreInput1", "scoreInput2", "scoreInput3", "scoreInput4"].forEach(id => {
        const input = document.getElementById(id);
        input.addEventListener("focus", () => setTimeout(() => input.select(), 0));
    });

    renderMatch(state.current);
    refreshLeaderboard();
    setupBackNavigation();
  });

// ---- Stored tournament state ----

function isValidState(st) {
    // Structure check of the stored tournament before it is used
    const isNameList = list => Array.isArray(list) && list.every(p => typeof p === 'string');
    if (!st.setup || !['single', 'double'].includes(st.setup.type)) return false;
    if (!['1', '2'].includes(String(st.setup.courts))) return false;
    if (!isNameList(st.players)) return false;
    if (st.players.length < Schedule.playersPerMatch(st.setup)) return false;
    if (!Array.isArray(st.matches)) return false;
    // startBench is optional (older tournaments have none)
    if (st.startBench !== undefined) {
        if (!isNameList(st.startBench)) return false;
        if (new Set(st.startBench).size !== st.startBench.length) return false;
        if (!st.startBench.every(p => st.players.includes(p))) return false;
        if (st.startBench.length > st.players.length - Schedule.playersPerMatch(st.setup)) return false;
    }
    const matchesOk = st.matches.every(m => m && isNameList(m.sittingOut) &&
        Array.isArray(m.courts) && Array.isArray(m.scores) && m.courts.length === m.scores.length &&
        m.courts.every(c => c && isNameList(c.a) && isNameList(c.b)));
    if (!matchesOk) return false;
    return st.matches.length === 0 ? st.current === 0
        : Number.isInteger(st.current) && st.current >= 0 && st.current < st.matches.length;
}

function createNextMatch() {
    // Next match from the fixed rotation, based on all stored matches
    const history = state.matches;
    // The chosen start bench only affects the first match
    const planned = Schedule.nextMatch(state.players, state.setup, history, undefined, state.startBench);
    return {
        courts: planned.courts,
        sittingOut: planned.sittingOut,
        scores: planned.courts.map(() => [null, null]),
        round: Schedule.roundInfo(state.players, state.setup, history),
        done: false
    };
}

const COURT_PLAYER_IDS = [
    { a: ["player1", "player2"], b: ["player3", "player4"] },
    { a: ["player5", "player6"], b: ["player7", "player8"] }
];
const COURT_SCORE_IDS = [
    ["scoreInput1", "scoreInput2"],
    ["scoreInput3", "scoreInput4"]
];

function courtCount() {
    return parseInt(state.setup.courts);
}

function renderMatch(index) {
    // Show a stored match with its stored scores
    const match = state.matches[index];
    const twoCourts = match.courts.length === 2;

    match.courts.forEach((court, c) => {
        const ids = COURT_PLAYER_IDS[c];
        ids.a.forEach((id, i) => { document.getElementById(id).textContent = court.a[i] || ""; });
        ids.b.forEach((id, i) => { document.getElementById(id).textContent = court.b[i] || ""; });
        COURT_SCORE_IDS[c].forEach((id, i) => {
            const value = match.scores[c][i];
            document.getElementById(id).value = value === null ? "" : value;
        });
    });

    document.getElementById("courtCard2").hidden = !twoCourts;
    updateMatchHead(index);

    if (match.sittingOut.length > 0) {
        setSittingOut(match.sittingOut);
    } else {
        document.getElementById("sittingOut").replaceChildren();
    }

    clearError();
    updateNextButton();
}

function updateMatchHead(index) {
    // "Match 5" and, when known, "Round 2 · match 3 of 10"
    document.getElementById("matchTitle").textContent = t('game.matchTitle', { n: index + 1 });
    const round = state.matches[index].round;
    document.getElementById("roundInfo").textContent = round && round.round
        ? t('game.roundInfo', { round: round.round, game: round.game, total: round.total })
        : "";
}

function readCourtScores() {
    // Scores from the inputs, null when a field is empty
    const scores = [];
    for (let c = 0; c < courtCount(); c++) {
        scores.push(COURT_SCORE_IDS[c].map(id => {
            const value = document.getElementById(id).value;
            return value === "" ? null : parseInt(value);
        }));
    }
    return scores;
}

function saveCurrentScores() {
    const match = state.matches[state.current];
    const scores = readCourtScores();
    if (!match.done) {
        // Unfinished match: keep whatever is typed, also incomplete scores
        match.scores = scores;
        saveState(state);
    } else if (scoresAreValid(scores)) {
        // Finished match being corrected: only store complete, valid scores
        match.scores = scores;
        saveState(state);
        refreshLeaderboard();
    }
}

function scoresAreValid(scores) {
    // Every court has both scores, and they add up to the selected points
    const points = parseInt(state.setup.points);
    return scores.every(([a, b]) => a !== null && b !== null && a + b === points);
}

function previousMatch() {
    // Go one match back; from the first match, go to the start page
    if (state.current === 0) {
        window.location.href = startPageUrl();
        return;
    }
    state.current--;
    saveState(state);

    document.getElementById("leaderboardFieldset").style.display = "none";
    document.body.classList.remove("lb-open");
    document.getElementById("infoFieldset").style.display = "none";

    renderMatch(state.current);
    refreshLeaderboard();
}

// Extra history entries kept so back/forward swipes move between matches
const HISTORY_ENTRIES = 5;

function setupBackNavigation() {
    // Catch the phone's back/forward swipe: it moves one match instead of leaving.
    // Browsers skip history entries added without a user interaction, so entries
    // are added on a tap/key press. Each entry has a depth: 0 is the page itself.
    const depthOf = st => (st && st.padelTrap) ? st.depth : 0;
    let depth = depthOf(history.state);

    const armTrap = () => {
        // Refill only when few back steps are left, to keep forward entries otherwise
        if (depth > 1) return;
        while (depth < HISTORY_ENTRIES) {
            depth++;
            history.pushState({ padelTrap: true, depth: depth }, "");
        }
    };
    ['click', 'touchend', 'keydown'].forEach(type => {
        document.addEventListener(type, armTrap, true);
    });

    window.addEventListener('popstate', event => {
        const newDepth = depthOf(event.state);
        const steps = newDepth - depth;
        depth = newDepth;

        if (steps > 0) {
            for (let i = 0; i < steps; i++) forwardMatch();
            return;
        }
        for (let i = 0; i < -steps; i++) {
            if (state.current === 0) {
                window.location.href = startPageUrl();
                return;
            }
            previousMatch();
        }
    });
}

function forwardMatch() {
    // Go one stored match forward; never creates a new match
    if (state.current >= state.matches.length - 1) return;
    state.current++;
    saveState(state);

    document.getElementById("leaderboardFieldset").style.display = "none";
    document.body.classList.remove("lb-open");
    document.getElementById("infoFieldset").style.display = "none";

    renderMatch(state.current);
    refreshLeaderboard();
}

function updateNextButton() {
    // Next is enabled when every court has both scores filled in
    const filled = readCourtScores().every(pair => pair[0] !== null && pair[1] !== null);
    document.getElementById("nextMatchButton").disabled = !filled;
}

function computeStandings() {
    // Leaderboard from the stored results of all finished matches
    const standings = {};
    state.players.forEach(name => {
        standings[name] = { score: 0, games: 0, average: 0, win: 0, lost: 0, draw: 0 };
    });

    state.matches.filter(match => match.done).forEach(match => {
        match.courts.forEach((court, c) => {
            const [scoreA, scoreB] = match.scores[c];
            court.a.forEach(name => {
                standings[name].score += scoreA;
                standings[name].games += 1;
                if (scoreA > scoreB) standings[name].win += 1; else standings[name].lost += 1;
            });
            court.b.forEach(name => {
                standings[name].score += scoreB;
                standings[name].games += 1;
                if (scoreB > scoreA) standings[name].win += 1; else standings[name].lost += 1;
            });
        });
    });

    Object.values(standings).forEach(data => {
        if (data.games > 0) {
            const avg = data.score / data.games;
            data.average = avg % 1 === 0 ? avg : avg.toFixed(1);
        }
    });
    return standings;
}

function refreshLeaderboard() {
    showLeaderboard(computeStandings());
    document.getElementById("leaderboardButton").disabled = !state.matches.some(match => match.done);
}

function setSittingOut(names) {
    // Show the players sitting out, inserting names as text (not HTML)
    const sittingOut = document.getElementById("sittingOut");
    const label = document.createElement("strong");
    label.textContent = t('game.sittingOut');
    sittingOut.replaceChildren(label, document.createTextNode(" " + names.join(', ')));
}

function updateScoreCourt1() {
    // function which updates the score for court 1
    const scoreInput1 = document.getElementById("scoreInput1");
    const scoreInput2 = document.getElementById("scoreInput2");
    const nextMatchButton = document.getElementById("nextMatchButton");


    let value1 = parseInt(scoreInput1.value) || 0;
    let value2 = parseInt(scoreInput2.value) || 0;

    const gamePoints = gameSummary[1];  // Assume gameSummary[1] is set elsewhere
    const gameScoreCourt1 = [];

    if (value1 > gamePoints || value2 > gamePoints || value1 < 0 || value2 < 0) {
        showError(() => t('game.maxScore', { points: gamePoints }));
        nextMatchButton.disabled = true; // disable nextMatchButton
    } else {
        clearError();

        if (document.activeElement === scoreInput1 && scoreInput1.value !== "") {
            scoreInput2.value = gamePoints - value1;
        } else if (document.activeElement === scoreInput2 && scoreInput2.value !== "") {
            scoreInput1.value = gamePoints - value2;
        }

        // Update values in the gameScoreCourt1 array
        value1 = parseInt(scoreInput1.value);
        value2 = parseInt(scoreInput2.value);
        gameScoreCourt1.push(value1, value2);

        // Store the scores of the current match
        saveCurrentScores();

        // Enable and disable the nextbutton
        if (gameSummary[2] === "single" && gameSummary[3] === "1") {
            // Single and 1 court 
            nextMatchButton.disabled = !(scoreInput1.value);

        } else if (gameSummary[2] === "double" && gameSummary[3] === "1") {
            // Single and 2 court
            nextMatchButton.disabled = !(scoreInput1.value);
        } else {
            // Two courts 
            // Enable button if both scores are entered
            nextMatchButton.disabled = !(scoreInput1.value && scoreInput2.value);

            // Enable button if all required scores are entered
            const court1Filled = scoreInput1.value && scoreInput2.value;
            const court2Filled =  document.getElementById("scoreInput3").value && document.getElementById("scoreInput4").value;
            nextMatchButton.disabled = !(court1Filled && court2Filled);
        }

    }
}

function updateScoreCourt2() {
    // function which updates the score fro court 2
    const scoreInput3 = document.getElementById("scoreInput3");
    const scoreInput4 = document.getElementById("scoreInput4");
    const nextMatchButton = document.getElementById("nextMatchButton");

    let value3 = parseInt(scoreInput3.value) || 0;
    let value4 = parseInt(scoreInput4.value) || 0;

    const gamePoints = gameSummary[1];  // Assume gameSummary[1] is set elsewhere
    const gameScoreCourt2 = [];

    if (value3 > gamePoints || value4 > gamePoints || value3 < 0 || value4 < 0) {
        showError(() => t('game.maxScore', { points: gamePoints }));
        nextMatchButton.disabled = true; // disable nextMatchButton
    } else {
        clearError();

        if (document.activeElement === scoreInput3 && scoreInput3.value !== "") {
            scoreInput4.value = gamePoints - value3;
        } else if (document.activeElement === scoreInput4 && scoreInput4.value !== "") {
            scoreInput3.value = gamePoints - value4;
        }

        // Update values in the gameScoreCourt1 array
        value3 = parseInt(scoreInput3.value);
        value4 = parseInt(scoreInput4.value);
        gameScoreCourt2.push(value3, value4);

        // Store the scores of the current match
        saveCurrentScores();

        // Enable button if all required scores are entered
        const court1Filled = document.getElementById("scoreInput1").value && document.getElementById("scoreInput2").value;
        const court2Filled = scoreInput3.value && scoreInput4.value;
        nextMatchButton.disabled = !(court1Filled && court2Filled);
    
    }
}

function nextMatch() {
    const scoreInput1 = document.getElementById("scoreInput1");
    const scoreInput2 = document.getElementById("scoreInput2");
    const scoreInput3 = document.getElementById("scoreInput3");
    const scoreInput4 = document.getElementById("scoreInput4");
    const leaderboard = document.getElementById("leaderboardFieldset");
    let infoFieldset = document.getElementById("infoFieldset");
    var value1 = parseInt(scoreInput1.value) || 0;
    var value2 = parseInt(scoreInput2.value) || 0;
    var value3 = parseInt(scoreInput3.value) || 0;
    var value4 = parseInt(scoreInput4.value) || 0;

    // A court score is valid when both fields are filled and add up to the selected points
    const gamePoints = parseInt(gameSummary[1]);
    const isValidCourtScore = (inputA, inputB) =>
        inputA.value !== "" && inputB.value !== "" &&
        parseInt(inputA.value) + parseInt(inputB.value) === gamePoints;

    const court1Valid = isValidCourtScore(scoreInput1, scoreInput2);
    const court2Valid = gameSummary[3] !== '2' || isValidCourtScore(scoreInput3, scoreInput4);

    if (!court1Valid || !court2Valid) {
        showError(() => t('game.finalScore', { points: gamePoints }));

    } else {
        clearError(); // Erease error message

        // Store the result of this match
        const match = state.matches[state.current];
        match.scores = readCourtScores();
        match.done = true;

        if (state.current === state.matches.length - 1) {
            // Last stored match: plan a new one and store it
            state.matches.push(createNextMatch());
        }
        state.current++;
        saveState(state);

        // Hide leaderboard and info
        leaderboard.style.display = "none";
        document.body.classList.remove("lb-open");
        infoFieldset.style.display = "none";

        renderMatch(state.current);
        refreshLeaderboard();
    }; 
} 

// Function giving the error shown now, so it can be redrawn in another language
let errorText = null;

function showError(text) {
    errorText = text;
    let errorMessageElement = document.getElementById("errorMessage");
    errorMessageElement.textContent = text();
    hasError = true;
    errorMessageElement.style.display = "block"; // Display the error message
    errorMessageElement.style.display = "flex";
}

function clearError() {
    errorText = null;
    let errorMessageElement = document.getElementById("errorMessage");
    errorMessageElement.textContent = "";
    errorMessageElement.style.display = "none"; // Hide the error message
    hasError = false;
    document.querySelector("button[onclick='nextMatch()']").disabled = false; // Enable the "Next match" button
}

function renderInfo() {
    let infoElement = document.getElementById("info");
    // Round position of the match being viewed (not stored for older tournaments)
    const round = state.matches[state.current].round;
    var noRounds = "";
    if (round && round.round) {
        noRounds = "<strong>" + t('info.round') + "</strong> " + round.round + "<br>" +
                   "<strong>" + t('info.matchInRound') + "</strong> " + round.game + '/' + round.total;
    } else if (round) {
        noRounds = "<strong>" + t('info.noRounds') + "</strong> " + round.game + '/' + round.total;
    }
    var courtType = gameSummary[2] === 'double' ? "Double" : "Single";

    infoElement.innerHTML = "<strong>" + t('info.type') + "</strong> " + "Americano" + "<br>" +
                            "<strong>" + t('info.courtType') + "</strong> " + courtType + "<br>" +
                            "<strong>" + t('info.players') + "</strong> " + players.length + "<br>" +
                            noRounds + "<br>"
}

function infoFieldset() {
    let infoFieldset = document.getElementById("infoFieldset");
    renderInfo();

    if (infoFieldset.style.display === "none") {
        infoFieldset.style.display = "block"; // Show the fieldset
    } else {
        infoFieldset.style.display = "none";  // Hide the fieldset
    }
}

function hideShowLeaderboard() {
    // Full-screen leaderboard panel; the page behind does not scroll while it is open
    const leaderboard = document.getElementById("leaderboardFieldset");
    const open = leaderboard.style.display === "none";
    leaderboard.style.display = open ? "flex" : "none";
    document.body.classList.toggle("lb-open", open);
}

// Redraw generated text when the language is changed in the menu
document.addEventListener('padelscore:languagechange', () => {
    updateMatchHead(state.current);
    const sittingOut = state.matches[state.current].sittingOut;
    if (sittingOut.length > 0) setSittingOut(sittingOut);
    if (document.getElementById("infoFieldset").style.display !== "none") renderInfo();
    refreshLeaderboard();
    if (errorText) document.getElementById("errorMessage").textContent = errorText();
});

document.addEventListener("keydown", event => {
    const leaderboard = document.getElementById("leaderboardFieldset");
    if (event.key === "Escape" && leaderboard && leaderboard.style.display !== "none") {
        hideShowLeaderboard();
    }
});
