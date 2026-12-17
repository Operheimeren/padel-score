// Tests for js/schedule.js. Run with: node tests/schedule.test.js
// Simulates many rounds for every allowed combination and checks the scheduling rules.

const Schedule = require('../js/schedule.js');

const SEEDS = 20;
const ROUNDS = 6; // ideal round lengths simulated per seed

function mulberry32(seed) {
    return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

const key = (x, y) => (x < y ? x + '|' + y : y + '|' + x);

function pairsOfMatch(match, double) {
    // Partner pairs (double) or meeting pairs (single)
    return match.courts.flatMap(court => double ? [court.a, court.b] : [[court.a[0], court.b[0]]]);
}

function runCase(type, courts, n, benchMode) {
    // benchMode: 'random' (no chosen start bench), 'one' (one chosen) or 'max' (all chosen)
    const setup = { format: 'americano', points: '21', type, courts: String(courts) };
    const players = Array.from({ length: n }, (_, i) => 'P' + (i + 1));
    const double = type === 'double';
    const allPairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) allPairs.push(key(players[i], players[j]));
    const perMatch = Schedule.playersPerMatch(setup);
    const idealRound = Math.ceil(allPairs.length / (double ? 2 * courts : courts));
    const matchesPerSeed = ROUNDS * idealRound;

    const r = {
        errors: [], earlyRepeats: 0, consecutiveSits: 0, unfairSits: 0,
        roundLengths: new Map(), opponentSpread: 0, maxMs: 0, totalMs: 0, matches: 0
    };

    for (let seed = 1; seed <= SEEDS; seed++) {
        const rng = mulberry32(seed * 7919 + n * 31 + courts);
        const history = [];
        const partner = new Map(allPairs.map(k => [k, 0]));
        const opponent = new Map(allPairs.map(k => [k, 0]));
        const sit = new Map(players.map(p => [p, 0]));
        let roundStart = 0;
        let round = 1;

        // Chosen start bench: random players, picked with the seed's rng
        const sitCount = n - perMatch;
        const benchSize = benchMode === 'one' ? 1 : benchMode === 'max' ? sitCount : 0;
        const startBench = benchSize === 0 ? [] : players.slice().sort(() => rng() - 0.5).slice(0, benchSize);

        for (let m = 0; m < matchesPerSeed; m++) {
            const t0 = process.hrtime.bigint();
            const match = Schedule.nextMatch(players, setup, history, rng, startBench);
            const ms = Number(process.hrtime.bigint() - t0) / 1e6;
            r.maxMs = Math.max(r.maxMs, ms);
            r.totalMs += ms;
            r.matches++;

            // Rule 1: everyone exactly once, nobody on two courts
            const onCourt = match.courts.flatMap(c => c.a.concat(c.b));
            const everyone = onCourt.concat(match.sittingOut);
            if (new Set(onCourt).size !== onCourt.length) r.errors.push(`seed ${seed} match ${m + 1}: player on two courts`);
            if (everyone.length !== n || new Set(everyone).size !== n) r.errors.push(`seed ${seed} match ${m + 1}: players missing or duplicated`);
            if (onCourt.length !== perMatch) r.errors.push(`seed ${seed} match ${m + 1}: wrong number on court`);
            match.courts.forEach(c => {
                if (c.a.length !== (double ? 2 : 1) || c.b.length !== (double ? 2 : 1)) r.errors.push(`seed ${seed} match ${m + 1}: wrong team size`);
            });

            // Chosen start bench sits out the first match, the rest is filled up
            if (m === 0 && startBench.some(p => !match.sittingOut.includes(p))) {
                r.errors.push(`seed ${seed}: start bench ${startBench} not all sitting out (${match.sittingOut})`);
            }

            // Rule 4: a pair should not repeat before all pairs have had their turn
            const minBefore = Math.min(...partner.values());
            pairsOfMatch(match, double).forEach(([x, y]) => {
                if (partner.get(key(x, y)) > minBefore) r.earlyRepeats++;
            });

            // Rule 3: sitting out twice in a row
            if (history.length > 0) {
                const last = new Set(history[history.length - 1].sittingOut);
                match.sittingOut.forEach(p => { if (last.has(p)) r.consecutiveSits++; });
            }

            // Apply the match
            match.sittingOut.forEach(p => sit.set(p, sit.get(p) + 1));
            pairsOfMatch(match, double).forEach(([x, y]) => partner.set(key(x, y), partner.get(key(x, y)) + 1));
            if (double) match.courts.forEach(c => c.a.forEach(x => c.b.forEach(y => opponent.set(key(x, y), opponent.get(key(x, y)) + 1))));
            history.push(match);

            // Rule 2: sit-out counts never differ by more than 1
            const sits = [...sit.values()];
            if (Math.max(...sits) - Math.min(...sits) > 1) r.unfairSits++;

            // Round length: a round ends when every pair has had one more turn
            const minAfter = Math.min(...partner.values());
            if (minAfter + 1 > round) {
                const len = history.length - roundStart;
                r.roundLengths.set(len, (r.roundLengths.get(len) || 0) + 1);
                round = minAfter + 1;
                roundStart = history.length;
            }
        }

        if (double) {
            const counts = [...opponent.values()];
            r.opponentSpread = Math.max(r.opponentSpread, Math.max(...counts) - Math.min(...counts));
        }

        // roundInfo must agree with the simulated rounds
        const info = Schedule.roundInfo(players, setup, history);
        if (info.round !== round || info.game !== history.length - roundStart + 1 || info.total !== idealRound) {
            r.errors.push(`seed ${seed}: roundInfo ${JSON.stringify(info)} expected round ${round} game ${history.length - roundStart + 1} total ${idealRound}`);
        }
    }

    r.idealRound = idealRound;
    r.matchesPerSeed = matchesPerSeed;
    return r;
}

// Optional filter, e.g. "node tests/schedule.test.js double 2 14"
const [onlyType, onlyCourts, onlyN] = process.argv.slice(2);

let failed = 0;
for (const type of ['single', 'double']) {
    for (const courts of [1, 2]) {
        const limits = Schedule.playerLimits({ type, courts: String(courts) });
        for (let n = limits.min; n <= limits.max; n++) for (const benchMode of ['random', 'one', 'max']) {
            if (onlyType && (type !== onlyType || (onlyCourts && String(courts) !== onlyCourts) || (onlyN && String(n) !== onlyN))) continue;
            // A chosen start bench only exists when someone has to sit out
            if (benchMode !== 'random' && n === Schedule.playersPerMatch({ type, courts: String(courts) })) continue;
            const r = runCase(type, courts, n, benchMode);
            const lengths = [...r.roundLengths.entries()].sort((a, b) => a[0] - b[0]).map(([len, cnt]) => `${len}x${cnt}`).join(' ');
            const ok = r.errors.length === 0 && r.unfairSits === 0 && r.consecutiveSits === 0;
            if (!ok) failed++;
            console.log(
                `${ok ? 'OK  ' : 'FAIL'} ${type} ${courts} court(s) ${String(n).padStart(2)} players bench=${benchMode.padEnd(6)}: ` +
                `earlyRepeats=${r.earlyRepeats} consecutiveSits=${r.consecutiveSits} unfairSits=${r.unfairSits} ` +
                `round ideal=${r.idealRound} actual=[${lengths}]` +
                (type === 'double' ? ` opponentSpread=${r.opponentSpread}` : '') +
                ` ms avg=${(r.totalMs / r.matches).toFixed(2)} max=${r.maxMs.toFixed(1)}`
            );
            r.errors.slice(0, 3).forEach(e => console.log('     ' + e));
        }
    }
}
console.log(failed === 0 ? '\nAll hard rules passed.' : `\n${failed} case(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
