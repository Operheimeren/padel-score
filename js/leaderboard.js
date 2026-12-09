// Column the leaderboard is sorted by: 'score' (default) or 'average'
let leaderboardSortKey = (typeof state !== 'undefined' && state && state.sortKey) || 'score';
// Last data passed to showLeaderboard, used to re-render when sorting changes
let lastLeaderboardData = null;

function sortLeaderboardData(gameObject) {
    // Sort by the selected column (highest first), wins as tiebreak
    const value = data => leaderboardSortKey === 'average'
        ? (data.games > 0 ? data.score / data.games : 0)
        : data.score;

    const sorted = {};
    Object.entries(gameObject)
        .sort(([, a], [, b]) => (value(b) - value(a)) || (b.win - a.win))
        .forEach(([name, data]) => { sorted[name] = data; });
    return sorted;
}

function createSortableHeader(label, sortKey) {
    // Header cell which sorts the leaderboard by sortKey when clicked
    const header = document.createElement('div');
    const isActive = leaderboardSortKey === sortKey;
    header.className = 'leaderboard-header sortable' + (isActive ? ' sort-active' : '');
    header.textContent = isActive ? label + ' ▼' : label;
    header.addEventListener('click', () => {
        leaderboardSortKey = sortKey;
        // Remember the chosen sorting in the stored tournament
        state.sortKey = sortKey;
        saveState(state);
        showLeaderboard(lastLeaderboardData);
    });
    return header;
}

function showLeaderboard (gameObject) {
    // Remove any previously rendered leaderboard so it is not duplicated
    document.querySelectorAll('.table-container .leaderboard-grid').forEach(el => el.remove());

    lastLeaderboardData = gameObject;
    gameObject = sortLeaderboardData(gameObject);

    // Opprettet variabel med navn div som skal inneholde grid
    var div = document.createElement('div');

    // Oppretter ny class
    div.setAttribute('class', 'leaderboard-grid');

    //div.style()

    // Legger div under main class
    document.querySelector('.table-container').appendChild(div);

    // leaderboard header
    var d = document.createElement('div');
    d.setAttribute('class', 'leaderboard-header');
    d.innerHTML = "Player";
    div.appendChild(d); // append d to div class

    var d = document.createElement('div');
    d.setAttribute('class', 'leaderboard-header');
    d.innerHTML = "G";
    div.appendChild(d); // append d to div class

    var d = document.createElement('div');
    d.setAttribute('class', 'leaderboard-header');
    d.innerHTML = "W";
    div.appendChild(d); // append d to div class

    var d = document.createElement('div');
    d.setAttribute('class', 'leaderboard-header');
    d.innerHTML = "L";
    div.appendChild(d); // append d to div class

    div.appendChild(createSortableHeader("Avg.", 'average'));
    div.appendChild(createSortableHeader("Score", 'score'));

    for (let i=0; i<Object.keys(gameObject).length; i++) {

        const playerName = Object.keys(gameObject)[i] // Get the player name (key)
        const playerData = gameObject[playerName]

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-players');
        d.textContent = playerName;
        div.appendChild(d); // append d to div class

        // Get all keys from gameObject
        const keys = Object.keys(gameObject);
        console.log("Lenght: ", Object.keys(gameObject).length)

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-info');
        d.innerHTML = `${playerData.games}`;
        div.appendChild(d); // append d to div class

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-info');
        d.innerHTML = `${playerData.win}`
        div.appendChild(d); // append d to div class

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-info');
        d.innerHTML = `${playerData.lost}`
        div.appendChild(d); // append d to div class

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-info');
        d.innerHTML = `${playerData.average}`
        div.appendChild(d); // append d to div class

        var d = document.createElement('div');
        d.setAttribute('class', 'leaderboard-info');
        d.innerHTML = `${playerData.score}`
        div.appendChild(d); // append d to div class
    
    }
}