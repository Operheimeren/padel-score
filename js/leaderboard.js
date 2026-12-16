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

function createSortableHeader(label, sortKey, tag = 'div', baseClass = 'leaderboard-header') {
    // Header cell which sorts the leaderboard by sortKey when clicked
    const header = document.createElement(tag);
    const isActive = leaderboardSortKey === sortKey;
    header.className = baseClass + ' sortable' + (isActive ? ' sort-active' : '');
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

function leaderboardView() {
    // 'simple' (default) or 'extended', stored in the tournament state
    return state.leaderboardView === 'extended' ? 'extended' : 'simple';
}

function createViewToggle() {
    // Segmented switch between the simple and the extended leaderboard
    const toggle = document.createElement('div');
    toggle.className = 'leaderboard-toggle segmented';
    toggle.setAttribute('role', 'group');
    [['simple', t('lb.simple')], ['extended', t('lb.extended')]].forEach(([view, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        const active = view === leaderboardView();
        button.className = active ? 'toggle-active' : '';
        button.setAttribute('aria-pressed', String(active));
        button.addEventListener('click', () => {
            state.leaderboardView = view;
            saveState(state);
            showLeaderboard(lastLeaderboardData);
        });
        toggle.appendChild(button);
    });
    return toggle;
}

function playerResultInMatch(match, name) {
    // Points and outcome for one player in one stored match, or null if sitting out
    for (let c = 0; c < match.courts.length; c++) {
        const court = match.courts[c];
        const [scoreA, scoreB] = match.scores[c];
        if (court.a.includes(name)) return { points: scoreA, won: scoreA > scoreB };
        if (court.b.includes(name)) return { points: scoreB, won: scoreB > scoreA };
    }
    return null;
}

function showExtendedLeaderboard(sortedData) {
    // One row per player, one column per finished match, then Score, Avg. and W
    const matches = state.matches.filter(match => match.done);

    const wrapper = document.createElement('div');
    wrapper.className = 'leaderboard-extended';
    wrapper.appendChild(createViewToggle());

    const scroller = document.createElement('div');
    scroller.className = 'extended-scroll';
    const table = document.createElement('table');
    table.className = 'extended-table';

    const headRow = document.createElement('tr');
    const addHeader = text => {
        const th = document.createElement('th');
        th.textContent = text;
        headRow.appendChild(th);
        return th;
    };
    addHeader(t('lb.player')).className = 'player-col';
    matches.forEach((match, i) => addHeader(String(i + 1)));
    headRow.appendChild(createSortableHeader(t('lb.score'), 'score', 'th', 'total-col'));
    headRow.appendChild(createSortableHeader(t('lb.avg'), 'average', 'th', 'total-col'));
    addHeader(t('lb.wins')).className = 'total-col';
    const thead = document.createElement('thead');
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    Object.entries(sortedData).forEach(([name, data]) => {
        const row = document.createElement('tr');
        const nameCell = document.createElement('td');
        nameCell.className = 'player-col';
        nameCell.textContent = name;
        row.appendChild(nameCell);

        matches.forEach(match => {
            const td = document.createElement('td');
            const result = playerResultInMatch(match, name);
            if (result) {
                td.textContent = result.points;
                td.className = result.won ? 'win' : 'loss';
            }
            row.appendChild(td);
        });

        [data.score, data.average, data.win].forEach(value => {
            const td = document.createElement('td');
            td.className = 'total-col';
            td.textContent = value;
            row.appendChild(td);
        });
        tbody.appendChild(row);
    });
    table.appendChild(tbody);

    scroller.appendChild(table);
    wrapper.appendChild(scroller);
    document.querySelector('.table-container').appendChild(wrapper);
}

function showLeaderboard (gameObject) {
    // Remove any previously rendered leaderboard so it is not duplicated
    document.querySelectorAll('.table-container .leaderboard-grid, .table-container .leaderboard-extended')
        .forEach(el => el.remove());

    lastLeaderboardData = gameObject;
    gameObject = sortLeaderboardData(gameObject);

    if (leaderboardView() === 'extended') {
        showExtendedLeaderboard(gameObject);
        return;
    }

    showSimpleLeaderboard(gameObject);
}

function showSimpleLeaderboard(sortedData) {
    // One row per player: rank, name, games, wins, losses, average and score
    const wrapper = document.createElement('div');
    wrapper.className = 'leaderboard-grid';
    wrapper.appendChild(createViewToggle());

    const table = document.createElement('table');
    table.className = 'simple-table';

    const headRow = document.createElement('tr');
    const addHeader = (text, className) => {
        const th = document.createElement('th');
        th.textContent = text;
        th.className = className;
        headRow.appendChild(th);
    };
    addHeader('#', 'rank-col');
    addHeader(t('lb.player'), 'player-col');
    addHeader(t('lb.games'), 'num-col');
    addHeader(t('lb.wins'), 'num-col');
    addHeader(t('lb.losses'), 'num-col');
    headRow.appendChild(createSortableHeader(t('lb.avg'), 'average', 'th', 'num-col'));
    headRow.appendChild(createSortableHeader(t('lb.score'), 'score', 'th', 'num-col'));
    const thead = document.createElement('thead');
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    Object.entries(sortedData).forEach(([name, data], i) => {
        const row = document.createElement('tr');
        const addCell = (value, className) => {
            const td = document.createElement('td');
            td.textContent = value;
            td.className = className;
            row.appendChild(td);
        };
        addCell(i + 1, 'rank-col');
        addCell(name, 'player-col');
        addCell(data.games, 'num-col');
        addCell(data.win, 'num-col');
        addCell(data.lost, 'num-col');
        addCell(data.average, 'num-col' + (leaderboardSortKey === 'average' ? ' sorted-col' : ''));
        addCell(data.score, 'num-col' + (leaderboardSortKey === 'score' ? ' sorted-col' : ''));
        tbody.appendChild(row);
    });
    table.appendChild(tbody);

    wrapper.appendChild(table);
    document.querySelector('.table-container').appendChild(wrapper);
}
