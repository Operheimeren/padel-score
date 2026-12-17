// Fixed rotation schedule for americano.
// The next match is worked out from the stored matches only, so stored matches never change.
// Rules, in order of priority:
//   1. No player on two courts at the same time.
//   2. Nobody sits out twice before everyone has sat out once.
//   3. Nobody sits out two matches in a row unless it cannot be avoided.
//   4. Double: everyone partners everyone once per round. Single: everyone meets everyone once per round.
//   5. Double: opponents vary as much as possible.
// Ties are broken at random, so every round gets a new order.
// No DOM code: runs in the browser (window.Schedule) and in node (require).

(function (root) {
    'use strict';

    // How many sit-out choices are compared per match at most
    const MAX_SIT_OUT_OPTIONS = 300;
    // Look-ahead search for the rest of the round: limits keep it fast on a phone
    const SEARCH_NODE_BUDGET = 4000;
    const SEARCH_SIT_OUT_OPTIONS = 12;
    const SEARCH_CANDIDATES_PER_STEP = 8;
    // Score weights: lower score is better
    const WEIGHT_PARTNER_REPEAT = 1000;
    const WEIGHT_OPPONENT_REPEAT = 10;

    function teamSize(setup) {
        return setup.type === 'double' ? 2 : 1;
    }

    function courtCount(setup) {
        return parseInt(setup.courts, 10);
    }

    function playersPerMatch(setup) {
        return 2 * teamSize(setup) * courtCount(setup);
    }

    function playerLimits(setup) {
        // Double: max 7 per court, but max 13 on two courts (14 gives an
        // uneven rotation). Single: max 1 substitute per court.
        const c = courtCount(setup);
        return setup.type === 'double'
            ? { min: 4 * c, max: Math.min(7 * c, 13) }
            : { min: 2 * c, max: 3 * c };
    }

    function matrix(n) {
        return Array.from({ length: n }, () => new Array(n).fill(0));
    }

    function buildStats(players, setup, history) {
        // Counts from the stored matches, by player index
        const n = players.length;
        const index = new Map(players.map((p, i) => [p, i]));
        const sit = new Array(n).fill(0);
        const partner = matrix(n);   // double: played together; single: met each other
        const opponent = matrix(n);  // double only
        const double = setup.type === 'double';

        history.forEach(match => {
            match.sittingOut.forEach(p => { if (index.has(p)) sit[index.get(p)]++; });
            match.courts.forEach(court => {
                const a = court.a.map(p => index.get(p));
                const b = court.b.map(p => index.get(p));
                if (a.concat(b).some(i => i === undefined)) return;
                if (double) {
                    partner[a[0]][a[1]]++; partner[a[1]][a[0]]++;
                    partner[b[0]][b[1]]++; partner[b[1]][b[0]]++;
                    a.forEach(x => b.forEach(y => { opponent[x][y]++; opponent[y][x]++; }));
                } else {
                    partner[a[0]][b[0]]++; partner[b[0]][a[0]]++;
                }
            });
        });

        const lastSat = new Set();
        if (history.length > 0) {
            history[history.length - 1].sittingOut.forEach(p => {
                if (index.has(p)) lastSat.add(index.get(p));
            });
        }
        return { n, sit, partner, opponent, lastSat, minPartner: minPairCount(partner, n) };
    }

    function minPairCount(partner, n) {
        let min = Infinity;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) min = Math.min(min, partner[i][j]);
        }
        return min === Infinity ? 0 : min;
    }

    // ---- Combinatorics ----

    const matchingCache = new Map();

    function perfectMatchings(m) {
        // All ways to split positions 0..m-1 into pairs (m even), cached
        if (matchingCache.has(m)) return matchingCache.get(m);
        const result = [];
        const walk = (rest, pairs) => {
            if (rest.length === 0) { result.push(pairs); return; }
            const first = rest[0];
            for (let k = 1; k < rest.length; k++) {
                const others = rest.filter((_, idx) => idx !== 0 && idx !== k);
                walk(others, pairs.concat([[first, rest[k]]]));
            }
        };
        walk(Array.from({ length: m }, (_, i) => i), []);
        matchingCache.set(m, result);
        return result;
    }

    // Ways to put 4 pairs on 2 courts (court order does not matter)
    const TWO_COURT_GROUPINGS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];

    function combinations(items, k) {
        const result = [];
        const walk = (start, chosen) => {
            if (chosen.length === k) { result.push(chosen.slice()); return; }
            for (let i = start; i <= items.length - (k - chosen.length); i++) {
                chosen.push(items[i]);
                walk(i + 1, chosen);
                chosen.pop();
            }
        };
        walk(0, []);
        return result;
    }

    function shuffle(array, rng) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    // ---- Sitting out ----

    function sitOutOptions(stats, count, rng, fixed) {
        // Possible sets of player indices to sit out, all following rules 2 and 3.
        // fixed: indices that must sit out (chosen start bench, first match only)
        if (count === 0) return [[]];
        const all = Array.from({ length: stats.n }, (_, i) => i);

        if (fixed && fixed.length > 0) {
            // First match: nobody has sat out yet, so rules 2 and 3 hold for any choice.
            // The rest of the bench is filled at random among the others.
            const others = all.filter(i => !fixed.includes(i));
            let fill = combinations(others, count - fixed.length);
            if (fill.length > MAX_SIT_OUT_OPTIONS) fill = shuffle(fill, rng).slice(0, MAX_SIT_OUT_OPTIONS);
            else shuffle(fill, rng);
            return fill.map(option => fixed.concat(option));
        }
        const minSit = Math.min(...stats.sit);
        const least = all.filter(i => stats.sit[i] === minSit);

        // Rule 2: everyone with the fewest sit-outs goes first
        let forced = [];
        let pool = least;
        let k = count;
        if (least.length < count) {
            forced = least;
            pool = all.filter(i => stats.sit[i] === minSit + 1);
            k = count - least.length;
        }

        // Rule 3: avoid those who sat out the last match, unless there are too few others
        const fresh = pool.filter(i => !stats.lastSat.has(i));
        if (fresh.length < k) {
            forced = forced.concat(fresh);
            pool = pool.filter(i => stats.lastSat.has(i));
            k -= fresh.length;
        } else {
            pool = fresh;
        }

        let options = combinations(pool, k);
        if (options.length > MAX_SIT_OUT_OPTIONS) {
            options = shuffle(options, rng).slice(0, MAX_SIT_OUT_OPTIONS);
        }
        return options.map(option => forced.concat(option));
    }

    // ---- Courts ----

    function bestArrangement(playing, setup, stats, rng) {
        // Best way to put the playing indices on the courts: returns { score, courts }
        const c = courtCount(setup);
        let best = null;

        if (setup.type === 'single') {
            perfectMatchings(playing.length).forEach(pattern => {
                const pairs = pattern.map(([x, y]) => [playing[x], playing[y]]);
                let score = rng();
                pairs.forEach(([x, y]) => {
                    score += WEIGHT_PARTNER_REPEAT * (stats.partner[x][y] - stats.minPartner);
                });
                if (!best || score < best.score) {
                    best = { score, courts: pairs.map(([x, y]) => ({ a: [x], b: [y] })) };
                }
            });
            return best;
        }

        // Double: first split into partner pairs, then put the pairs against each other
        const groupings = c === 1 ? [[[0, 1]]] : TWO_COURT_GROUPINGS;
        perfectMatchings(playing.length).forEach(pattern => {
            const pairs = pattern.map(([x, y]) => [playing[x], playing[y]]);
            let partnerScore = 0;
            pairs.forEach(([x, y]) => {
                partnerScore += WEIGHT_PARTNER_REPEAT * (stats.partner[x][y] - stats.minPartner);
            });
            groupings.forEach(grouping => {
                let score = partnerScore + rng();
                grouping.forEach(([p, q]) => {
                    pairs[p].forEach(x => pairs[q].forEach(y => {
                        score += WEIGHT_OPPONENT_REPEAT * stats.opponent[x][y];
                    }));
                });
                if (!best || score < best.score) {
                    best = { score, courts: grouping.map(([p, q]) => ({ a: pairs[p], b: pairs[q] })) };
                }
            });
        });
        return best;
    }

    // ---- Look-ahead for the rest of the round ----

    function unusedMatchings(playing, isUnused) {
        // All ways to split the playing indices into pairs that are all still unused this round
        const result = [];
        const walk = (rest, pairs) => {
            if (rest.length === 0) { result.push(pairs); return; }
            const first = rest[0];
            for (let k = 1; k < rest.length; k++) {
                if (!isUnused(first, rest[k])) continue;
                const others = rest.filter((_, idx) => idx !== 0 && idx !== k);
                walk(others, pairs.concat([[first, rest[k]]]));
            }
        };
        walk(playing, []);
        return result;
    }

    function searchCandidates(stats, setup, sitCount, rng, fixed) {
        // Matches for the next step that only use unused pairs, best opponents first
        const isUnused = (x, y) => stats.partner[x][y] === stats.minPartner;
        const candidates = [];
        sitOutOptions(stats, sitCount, rng, fixed).slice(0, SEARCH_SIT_OUT_OPTIONS).forEach(sitOut => {
            const out = new Set(sitOut);
            const playing = [];
            for (let i = 0; i < stats.n; i++) if (!out.has(i)) playing.push(i);
            unusedMatchings(playing, isUnused).forEach(pairs => {
                if (setup.type === 'single') {
                    candidates.push({ score: rng(), sitOut, courts: pairs.map(([x, y]) => ({ a: [x], b: [y] })) });
                    return;
                }
                const groupings = courtCount(setup) === 1 ? [[[0, 1]]] : TWO_COURT_GROUPINGS;
                groupings.forEach(grouping => {
                    let score = rng();
                    grouping.forEach(([p, q]) => pairs[p].forEach(x => pairs[q].forEach(y => {
                        score += WEIGHT_OPPONENT_REPEAT * stats.opponent[x][y];
                    })));
                    candidates.push({ score, sitOut, courts: grouping.map(([p, q]) => ({ a: pairs[p], b: pairs[q] })) });
                });
            });
        });
        candidates.sort((x, y) => x.score - y.score);
        return candidates.slice(0, SEARCH_CANDIDATES_PER_STEP);
    }

    function applyMatch(stats, candidate, direction) {
        // Add (direction 1) or remove (direction -1) a planned match from the counts
        const double = candidate.courts[0].a.length === 2;
        candidate.sitOut.forEach(i => { stats.sit[i] += direction; });
        candidate.courts.forEach(({ a, b }) => {
            if (double) {
                stats.partner[a[0]][a[1]] += direction; stats.partner[a[1]][a[0]] += direction;
                stats.partner[b[0]][b[1]] += direction; stats.partner[b[1]][b[0]] += direction;
                a.forEach(x => b.forEach(y => { stats.opponent[x][y] += direction; stats.opponent[y][x] += direction; }));
            } else {
                stats.partner[a[0]][b[0]] += direction; stats.partner[b[0]][a[0]] += direction;
            }
        });
    }

    function planRestOfRound(stats, setup, sitCount, rng, fixed) {
        // Depth-first search for matches that use up the unused pairs of this round,
        // leaving only the leftover that cannot be avoided. Returns the first match, or null.
        const n = stats.n;
        const pairsPerMatch = setup.type === 'double' ? 2 * courtCount(setup) : courtCount(setup);
        let unused = 0;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (stats.partner[i][j] === stats.minPartner) unused++;
        const target = unused % pairsPerMatch;
        if (unused === target) return null; // end of round: leftover pairs are mixed with the next round

        let nodes = 0;
        const dfs = (remaining) => {
            if (remaining === target) return [];
            if (++nodes > SEARCH_NODE_BUDGET) return null;
            // The fixed bench only applies to the first step (the match being planned)
            const stepFixed = remaining === unused ? fixed : null;
            for (const candidate of searchCandidates(stats, setup, sitCount, rng, stepFixed)) {
                const savedLastSat = stats.lastSat;
                applyMatch(stats, candidate, 1);
                stats.lastSat = new Set(candidate.sitOut);
                const rest = dfs(remaining - pairsPerMatch);
                applyMatch(stats, candidate, -1);
                stats.lastSat = savedLastSat;
                if (rest) return [candidate].concat(rest);
                if (nodes > SEARCH_NODE_BUDGET) return null;
            }
            return null;
        };
        const plan = dfs(unused);
        return plan && plan.length > 0 ? plan[0] : null;
    }

    // ---- Public ----

    function nextMatch(players, setup, history, rng, startBench) {
        // Next match: { courts: [{ a: [names], b: [names] }], sittingOut: [names] }
        // startBench: optional names chosen to sit out the first match; ignored after that
        rng = rng || Math.random;
        const stats = buildStats(players, setup, history);
        const sitCount = players.length - playersPerMatch(setup);
        if (sitCount < 0) throw new Error('Too few players for this setup');

        let fixed = null;
        if (history.length === 0 && startBench && startBench.length > 0) {
            fixed = startBench.map(name => players.indexOf(name));
            if (fixed.some(i => i < 0)) throw new Error('Start bench has unknown players');
            if (new Set(fixed).size !== fixed.length) throw new Error('Start bench has duplicates');
            if (fixed.length > sitCount) throw new Error('Start bench is larger than the number sitting out');
        }

        // First choice: a match that lets the rest of the round work out perfectly
        let best = null;
        const planned = planRestOfRound(stats, setup, sitCount, rng, fixed);
        if (planned) {
            best = { arrangement: { courts: planned.courts }, out: new Set(planned.sitOut) };
        }

        // Otherwise (end of round, or search gave up): best match on its own
        if (!best) sitOutOptions(stats, sitCount, rng, fixed).forEach(sitOut => {
            const out = new Set(sitOut);
            const playing = [];
            for (let i = 0; i < stats.n; i++) if (!out.has(i)) playing.push(i);
            const arrangement = bestArrangement(playing, setup, stats, rng);
            if (!best || arrangement.score < best.score) best = { arrangement, out };
        });

        // Random court order and sides
        const courts = shuffle(best.arrangement.courts.slice(), rng).map(court =>
            rng() < 0.5 ? court : { a: court.b, b: court.a });

        return {
            courts: courts.map(court => ({
                a: court.a.map(i => players[i]),
                b: court.b.map(i => players[i])
            })),
            sittingOut: players.filter((_, i) => best.out.has(i))
        };
    }

    function roundInfo(players, setup, history) {
        // Round of the next match: a round ends when every pair has played together
        // (single: met) once more. { round, game, total }; total is the ideal round length.
        const n = players.length;
        const pairsPerMatch = setup.type === 'double' ? 2 * courtCount(setup) : courtCount(setup);
        const total = Math.ceil((n * (n - 1) / 2) / pairsPerMatch);

        let round = 1;
        let start = 0;
        for (let i = 0; i <= history.length; i++) {
            const min = minPairCount(buildStats(players, setup, history.slice(0, i)).partner, n);
            if (min + 1 > round) { round = min + 1; start = i; }
        }
        return { round, game: history.length - start + 1, total };
    }

    const Schedule = { nextMatch, roundInfo, playerLimits, playersPerMatch };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = Schedule;
    } else {
        root.Schedule = Schedule;
    }
})(typeof window !== 'undefined' ? window : globalThis);
