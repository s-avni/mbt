// ============================================================================
// tutor.js — "Why is this move better?" explanations for MBT.
//
// Pure, dependency-free backgammon analysis that turns GNUbg's ranking into a
// tutor-style explanation: exact shot counts, structure, race, game plan and
// the concepts behind the choice. Works offline, in the browser or in Node.
//
// Coordinate frame (always the player on roll, i.e. the trainee):
//   pos.me[1..24]  trainee checkers on their own point numbers (they move 24 -> 1)
//   pos.me[25]     trainee checkers on the bar
//   pos.opp[1..24] opponent checkers, indexed by the TRAINEE's point numbers
//                  (the opponent moves 1 -> 24; their home board is 19..24)
//   pos.opp[0]     opponent checkers on the bar
// ============================================================================
(function (global) {
    'use strict';

    const BAR = 25;

    // ------------------------------------------------------------------
    // Position basics
    // ------------------------------------------------------------------
    function emptyPos() {
        return { me: new Array(26).fill(0), opp: new Array(26).fill(0) };
    }

    function clonePos(p) {
        return { me: p.me.slice(), opp: p.opp.slice() };
    }

    function posKey(p) {
        return p.me.join(',') + '|' + p.opp.join(',');
    }

    // Swap sides: the opponent becomes the player on roll.
    function flip(p) {
        const q = emptyPos();
        for (let i = 0; i < 26; i++) {
            q.me[i] = p.opp[25 - i];
            q.opp[i] = p.me[25 - i];
        }
        return q;
    }

    const sum = (arr, from, to) => {
        let s = 0;
        for (let i = from; i <= to; i++) s += arr[i];
        return s;
    };

    function checkersOff(p, side) {
        return 15 - sum(p[side], 0, 25);
    }

    function pipCount(p) {
        let me = 0, opp = 0;
        for (let i = 1; i <= 25; i++) me += p.me[i] * i;
        for (let i = 0; i <= 24; i++) opp += p.opp[i] * (25 - i);
        return { me, opp };
    }

    // GNUbg Position ID -> position. The first half of the key is the player
    // not on roll, the second half the player on roll; each half lists that
    // player's points 1..24 (from their own side) followed by their bar.
    function decodePositionId(id) {
        if (!id || typeof id !== 'string') return null;
        let binary;
        try {
            const b64 = id.trim().replace(/-/g, '+').replace(/_/g, '/');
            const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
            binary = (typeof atob === 'function') ? atob(padded) : Buffer.from(padded, 'base64').toString('binary');
        } catch (e) {
            return null;
        }
        if (binary.length < 10) return null;
        const bits = [];
        for (let i = 0; i < 10; i++) {
            const byte = binary.charCodeAt(i);
            for (let b = 0; b < 8; b++) bits.push((byte >> b) & 1);
        }
        let k = 0;
        const readCount = () => {
            let c = 0;
            while (k < bits.length && bits[k] === 1) { c++; k++; }
            k++;
            return c;
        };
        const p = emptyPos();
        for (let theirPoint = 1; theirPoint <= 24; theirPoint++) p.opp[25 - theirPoint] = readCount();
        p.opp[0] = readCount();
        for (let point = 1; point <= 24; point++) p.me[point] = readCount();
        p.me[25] = readCount();
        if (sum(p.me, 0, 25) > 15 || sum(p.opp, 0, 25) > 15) return null;
        return p;
    }

    // ------------------------------------------------------------------
    // Moves
    // ------------------------------------------------------------------
    // "24/20*/16 13/7(2) bar/22 6/off" -> [[24,20],[20,16],[13,7],[13,7],[25,22],[6,0]]
    function parseMove(str) {
        if (!str) return [];
        const hops = [];
        const tokens = String(str).toLowerCase().replace(/\*/g, '').trim().split(/\s+/).filter(Boolean);
        const pt = (s) => (s === 'bar' || s === 'b') ? BAR : (s === 'off' ? 0 : parseInt(s, 10));
        for (const tok of tokens) {
            const m = tok.match(/^([^(]+)(?:\((\d)\))?$/);
            if (!m) continue;
            const count = m[2] ? parseInt(m[2], 10) : 1;
            const pts = m[1].split('/').filter(Boolean).map(pt);
            if (pts.length < 2 || pts.some(isNaN)) continue;
            for (let c = 0; c < count; c++) {
                for (let i = 0; i < pts.length - 1; i++) hops.push([pts[i], pts[i + 1]]);
            }
        }
        return hops;
    }

    // Apply one checker hop for the player on roll. Returns the hit point or 0.
    function applyHop(p, from, to) {
        p.me[from]--;
        if (to <= 0) return 0;
        let hit = 0;
        if (p.opp[to] === 1) {
            p.opp[to] = 0;
            p.opp[0]++;
            hit = to;
        }
        p.me[to]++;
        return hit;
    }

    function applyMove(pos, moveStr) {
        const p = clonePos(pos);
        const hits = [];
        let valid = true;
        for (const [from, to] of parseMove(moveStr)) {
            if (p.me[from] <= 0) { valid = false; continue; }
            const h = applyHop(p, from, Math.max(to, 0));
            if (h) hits.push(h);
        }
        return { pos: p, hits, valid };
    }

    function canMove(p, from, d) {
        if (p.me[from] <= 0) return false;
        if (p.me[BAR] > 0 && from !== BAR) return false;
        const to = from - d;
        if (to >= 1) return p.opp[to] < 2;
        // Bearing off
        if (sum(p.me, 7, 25) > 0) return false;
        if (to === 0) return true;
        return sum(p.me, from + 1, 6) === 0;
    }

    // All legal complete plays for the player on roll (deduplicated by result).
    function generatePlays(pos, d1, d2) {
        const results = new Map();
        let maxUsed = 0;
        const doubles = d1 === d2;
        const orders = doubles ? [[d1, d1, d1, d1]] : [[d1, d2], [d2, d1]];

        function record(p, used, firstDie) {
            if (used > maxUsed) maxUsed = used;
            const key = posKey(p);
            if (!results.has(key)) results.set(key, { pos: p, used, firstDie });
        }

        function dfs(p, dice, k, lastFrom) {
            if (k >= dice.length) { record(p, k, dice[0]); return; }
            const d = dice[k];
            let moved = false;
            const top = Math.min(BAR, doubles ? lastFrom : BAR);
            for (let from = top; from >= 1; from--) {
                if (!canMove(p, from, d)) continue;
                moved = true;
                const np = clonePos(p);
                applyHop(np, from, Math.max(from - d, 0));
                dfs(np, dice, k + 1, from);
            }
            if (!moved) record(p, k, dice[0]);
        }

        for (const dice of orders) dfs(clonePos(pos), dice, 0, BAR);
        let plays = [...results.values()].filter(r => r.used === maxUsed);
        if (!doubles && maxUsed === 1) {
            const big = Math.max(d1, d2);
            const withBig = plays.filter(r => r.firstDie === big);
            if (withBig.length) plays = withBig;
        }
        return plays.map(r => r.pos);
    }

    const ALL_ROLLS = (() => {
        const rolls = [];
        for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) rolls.push([b, a]);
        return rolls;
    })();
    const rollWeight = (r) => (r[0] === r[1] ? 1 : 2);

    // Which of the trainee's blots can the opponent hit, and with what rolls?
    // `pos` is the position after the trainee's move (opponent to roll).
    // Only blots on points <= maxPoint count: being hit on their 1-3 point costs
    // just a few pips, so those blots are not what "shots" usually means.
    function shotAnalysis(pos, maxPoint = 18) {
        const f = flip(pos);
        const blotIdx = [];
        for (let j = 1; j <= 24; j++) if (f.opp[j] === 1 && 25 - j <= maxPoint) blotIdx.push(j);
        const perBlot = {};
        blotIdx.forEach(j => { perBlot[25 - j] = { rolls: [], count: 0 }; });
        const hittingRolls = [];
        const doubleHitRolls = [];
        let total = 0, doubleHits = 0;
        if (blotIdx.length) {
            for (const r of ALL_ROLLS) {
                const plays = generatePlays(f, r[0], r[1]);
                const hitSet = new Set();
                let maxHitsInOnePlay = 0;
                for (const pl of plays) {
                    let n = 0;
                    for (const j of blotIdx) if (pl.opp[j] === 0) { hitSet.add(j); n++; }
                    if (n > maxHitsInOnePlay) maxHitsInOnePlay = n;
                }
                if (hitSet.size) {
                    total += rollWeight(r);
                    hittingRolls.push(r);
                    hitSet.forEach(j => {
                        perBlot[25 - j].rolls.push(r);
                        perBlot[25 - j].count += rollWeight(r);
                    });
                }
                if (maxHitsInOnePlay >= 2) {
                    doubleHits += rollWeight(r);
                    doubleHitRolls.push(r);
                }
            }
        }
        const sumOfParts = Object.values(perBlot).reduce((s, b) => s + b.count, 0);
        return { total, hittingRolls, perBlot, doubleHits, doubleHitRolls, sumOfParts };
    }

    // Rolls (for the trainee's NEXT turn, ignoring the opponent's reply) that
    // turn the single checker on `point` into a made point.
    function coverRolls(pos, point) {
        const rolls = [];
        let count = 0;
        for (const r of ALL_ROLLS) {
            if (generatePlays(pos, r[0], r[1]).some(pl => pl.me[point] >= 2)) {
                rolls.push(r);
                count += rollWeight(r);
            }
        }
        return { rolls, count };
    }

    // How many rolls does the opponent fail to enter from the bar?
    function danceCount(pos) {
        if (pos.opp[0] === 0) return 0;
        let dance = 0;
        for (const r of ALL_ROLLS) {
            const open = (d) => pos.me[d] < 2; // opponent enters on my d-point
            const canEnter = open(r[0]) || open(r[1]);
            if (!canEnter) dance += rollWeight(r);
        }
        return dance;
    }

    // "any 6, 5-1, 4-2, 3-3"
    function describeRolls(rolls) {
        if (!rolls.length) return 'no rolls';
        const set = new Set(rolls.map(r => r[0] + '-' + r[1]));
        const has = (a, b) => set.has(Math.max(a, b) + '-' + Math.min(a, b));
        const anyDice = [];
        for (let d = 6; d >= 1; d--) {
            let all = true;
            for (let o = 1; o <= 6; o++) if (!has(d, o)) { all = false; break; }
            if (all) anyDice.push(d);
        }
        const covered = (r) => anyDice.includes(r[0]) || anyDice.includes(r[1]);
        const rest = rolls.filter(r => !covered(r))
            .sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]))
            .map(r => r[0] + '-' + r[1]);
        const parts = anyDice.map(d => 'any ' + d);
        return parts.concat(rest).join(', ');
    }

    // ------------------------------------------------------------------
    // Features of a position (trainee's frame)
    // ------------------------------------------------------------------
    function longestRun(isMade) {
        let best = { len: 0, start: 0, end: 0 }, run = 0;
        for (let i = 1; i <= 24; i++) {
            if (isMade(i)) {
                run++;
                if (run > best.len) best = { len: run, start: i - run + 1, end: i };
            } else run = 0;
        }
        return best;
    }

    function features(p) {
        const pips = pipCount(p);
        let maxMe = 0, minOpp = 25;
        for (let i = 1; i <= 25; i++) if (p.me[i] > 0) maxMe = i;
        for (let i = 24; i >= 0; i--) if (p.opp[i] > 0) minOpp = i;
        const contact = maxMe > minOpp;

        const myPoints = [], blots = [], stacks = [], oppPoints = [], oppBlots = [];
        for (let i = 1; i <= 24; i++) {
            if (p.me[i] >= 2) myPoints.push(i);
            if (p.me[i] === 1) blots.push(i);
            if (p.me[i] >= 5) stacks.push(i);
            if (p.opp[i] >= 2) oppPoints.push(i);
            if (p.opp[i] === 1) oppBlots.push(i);
        }
        const homePoints = myPoints.filter(i => i <= 6);
        const oppHomePoints = oppPoints.filter(i => i >= 19);
        const anchors = myPoints.filter(i => i >= 19);
        const myPrime = longestRun(i => p.me[i] >= 2);
        const oppPrime = longestRun(i => p.opp[i] >= 2);
        // Opponent checkers stuck behind my prime (they move upward).
        let trappedOpp = 0;
        if (myPrime.len >= 4) for (let i = 0; i < myPrime.start; i++) trappedOpp += p.opp[i];
        let trappedMe = 0;
        if (oppPrime.len >= 4) for (let i = oppPrime.end + 1; i <= 25; i++) trappedMe += p.me[i];
        const backCheckers = sum(p.me, 19, 25);
        const oppBackCheckers = sum(p.opp, 0, 6);
        // Builders: checkers that can reach an open home/bar point with one die.
        const openTargets = [];
        for (let t = 2; t <= 7; t++) if (p.me[t] < 2) openTargets.push(t);
        let builders = 0;
        for (let i = 3; i <= 13; i++) {
            const spare = (i === 13) ? Math.max(0, p.me[i] - 2) : (p.me[i] >= 2 ? p.me[i] - 2 : p.me[i]);
            if (spare > 0 && openTargets.some(t => i - t >= 1 && i - t <= 6)) builders += spare;
        }
        return {
            pips, contact, myPoints, blots, stacks, oppPoints, oppBlots, homePoints, oppHomePoints, anchors,
            myPrime, oppPrime, trappedOpp, trappedMe, backCheckers, oppBackCheckers, builders,
            oppOnBar: p.opp[0], meOnBar: p.me[25],
            meOff: checkersOff(p, 'me'), oppOff: checkersOff(p, 'opp')
        };
    }

    // ------------------------------------------------------------------
    // Language helpers
    // ------------------------------------------------------------------
    function pointName(i, opts = {}) {
        if (i === 25) return 'the bar';
        if (i === 0) return 'off';
        if (i === 5) return 'your 5-point (the golden point)';
        if (i === 7) return 'your bar point (7)';
        if (i <= 6) return `your ${i}-point`;
        if (i === 13) return 'the midpoint (13)';
        if (i === 18) return 'their bar point (your 18)';
        if (i === 20) return `their 5-point${opts.anchor ? ' (the golden anchor)' : ''} (your 20)`;
        if (i >= 19) return `their ${25 - i}-point (your ${i})`;
        return `your ${i}-point`;
    }

    const pct = (n) => Math.round(n * 100 / 36);
    const rollsTxt = (n) => `${n}/36 rolls (${pct(n)}%)`;
    const list = (arr) => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
    const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;

    function severity(eqLoss) {
        const l = Math.abs(eqLoss || 0);
        if (l < 0.0005) return { key: 'equal', label: 'Equally good' };
        if (l < 0.02) return { key: 'tiny', label: 'Tiny inaccuracy — practically a coin flip' };
        if (l < 0.05) return { key: 'small', label: 'Small error' };
        if (l < 0.10) return { key: 'error', label: 'Clear error' };
        if (l < 0.20) return { key: 'blunder', label: 'Blunder' };
        return { key: 'big', label: 'Big blunder' };
    }

    function amount(d) {
        const a = Math.abs(d);
        if (a < 0.01) return null;
        if (a < 0.03) return 'slightly';
        if (a < 0.07) return 'noticeably';
        return 'far';
    }

    // ------------------------------------------------------------------
    // Concepts (short, tutor-style principle cards)
    // ------------------------------------------------------------------
    const CONCEPTS = {
        shots: {
            title: 'Counting shots',
            text: 'Before leaving a blot, count how many of the 36 rolls hit it. A direct shot (6 or fewer pips away) is hit by about 11–17 rolls; an indirect shot (7–12 away) by only 2–6. Blockers in between reduce the count. Professionals compare plays by these numbers, not by feel.'
        },
        safety: {
            title: 'Safety vs. risk',
            text: 'Risk is worth it when the reward is big (a key point, a strong attack) and the cost of getting hit is low. Being hit costs more when the opponent has a strong home board, when you are ahead in the race, and when the blot is far from the bar.'
        },
        hitting: {
            title: 'Hitting (tempo)',
            text: 'A hit sends the checker back and costs the opponent the pips it had travelled. It also takes away half their next turn, since they have to come in from the bar first. That is often worth leaving a return shot, especially early in the game or when your board is stronger than theirs.'
        },
        goldenPoint: {
            title: 'The golden point',
            text: 'Your 5-point is the most valuable point in the game. It blocks the opponent\'s 6s and 4s from their back checkers, starts a prime, and makes your home board stronger. Making it is almost always right.'
        },
        keyPoints: {
            title: 'Point-making priorities',
            text: 'Points in front of the opponent\'s back checkers block them. The usual priority is 5-point > 4-point > bar point (7) > 6-point > 3-point, but a point that extends an existing block is often worth more than its rank.'
        },
        prime: {
            title: 'Priming',
            text: 'Consecutive made points form a wall. Six in a row (a full prime) cannot be jumped; even 4–5 in a row trap checkers behind them. Build the prime in front of their back checkers, then walk it home.'
        },
        builders: {
            title: 'Builders & flexibility',
            text: 'Spare checkers within 6 pips of the points you want to make are builders. More builders means more rolls that make a point next turn. Diversify them (different distances) so that more numbers work.'
        },
        anchor: {
            title: 'Anchors',
            text: 'A point in the opponent\'s home board guarantees you can always come in from the bar and gives you shots later. The best anchors are their 5-point (golden anchor) and 4-point. With an anchor you can afford more risk elsewhere, because getting hit is much less dangerous.'
        },
        splitting: {
            title: 'Splitting the back checkers',
            text: 'Splitting gives you more ways to make an advanced anchor and makes it harder for the opponent to build their board unopposed. It is good when they have few builders aimed at your blots. Don\'t do it when they are ready to attack.'
        },
        stacking: {
            title: 'Avoid stacking',
            text: 'Piling 5+ checkers on one point wastes them: they don\'t block anything new and don\'t help make points. Spread spares to positions where they work as builders.'
        },
        race: {
            title: 'Race strategy',
            text: 'With no contact left, only pips matter. Count both sides. Lead by more than 8–10% and you are a clear favourite. In the bear-off, take a checker off whenever you can, fill gaps, and avoid wasting pips by stacking on low points.'
        },
        runningGame: {
            title: 'Ahead in the race? Disengage',
            text: 'When you lead in pips, contact only helps the opponent. Bring your checkers home safely, get your back checkers out, and avoid unnecessary exchanges of hits.'
        },
        holdingGame: {
            title: 'Holding game',
            text: 'Behind in the race with an anchor (ideally their 5, 4 or bar point), you wait for a shot as they bring checkers home. Keep the anchor, keep your timing (spare moves elsewhere), and don\'t give up the anchor just to run.'
        },
        blitz: {
            title: 'Blitzing',
            text: 'With checkers on the bar, a weak opponent board, and builders aimed at your home, attack hard: hit loose, make home points, and try to close them out. Each point you close adds 11 more rolls on which they stay on the bar. That is where gammons come from.'
        },
        entering: {
            title: 'Board strength & entering',
            text: 'An opponent on the bar fails to enter (dances) on (closed points / 6)² of rolls: 1 point = 1/36, 2 = 4/36, 3 = 9/36, 4 = 16/36, 5 = 25/36. Every new home point makes your hits stronger.'
        },
        timing: {
            title: 'Timing',
            text: 'Timing is how many pips you can play before you must break your important points. Behind in a priming battle, you want to keep checkers back so that you don\'t have to crush your board while waiting.'
        },
        gammons: {
            title: 'Gammons',
            text: 'A gammon counts double. Plays that attack (hitting, closing points, keeping their checkers back) win more gammons. Loose plays when the opponent has a strong position can lose more gammons. Sometimes the right move is about gammons rather than plain winning chances.'
        },
        bearoffContact: {
            title: 'Bearing in against contact',
            text: 'When the opponent still holds a point in your home or outfield, safety comes first. Clear points from the back, avoid gaps, and leave indirect shots instead of direct ones if you must leave something.'
        },
        duplication: {
            title: 'Duplication',
            text: 'If you must leave two blots, leave them so the same numbers hit both, or so the numbers that hit you are numbers the opponent needs for something else. The shots overlap, so fewer rolls hurt you in total.'
        }
    };

    // ------------------------------------------------------------------
    // Describe what a move does
    // ------------------------------------------------------------------
    function describeMove(start, moveStr) {
        const res = applyMove(start, moveStr);
        const after = res.pos;
        const items = [];
        const concepts = new Set();
        const hops = parseMove(moveStr);

        const pointedOn = res.hits.filter(h => after.me[h] >= 2);
        const looseHits = res.hits.filter(h => after.me[h] === 1);
        const runHits = res.hits.filter(h => after.me[h] === 0);
        if (pointedOn.length) {
            items.push(`hits and makes ${list(pointedOn.map(h => pointName(h)))} (pointing on their blot)`);
            concepts.add('hitting');
        }
        if (looseHits.length) {
            const where = list(looseHits.map(h => pointName(h)));
            items.push(res.hits.length > 1 && !pointedOn.length ? `hits twice (${where})` : `hits loose on ${where}`);
            concepts.add('hitting');
        }
        if (runHits.length) {
            items.push(`hits on ${list(runHits.map(h => pointName(h)))} and keeps going (hit-and-run)`);
            concepts.add('hitting');
        }
        // Points made / given up
        for (let i = 1; i <= 24; i++) {
            if (after.me[i] >= 2 && start.me[i] < 2) {
                if (pointedOn.includes(i)) continue;
                items.push(`makes ${pointName(i, { anchor: true })}`);
                if (i === 5) concepts.add('goldenPoint');
                else if (i >= 19) concepts.add('anchor');
                else if (i <= 7 || i === 8) concepts.add('keyPoints');
            }
        }
        for (let i = 1; i <= 24; i++) {
            if (start.me[i] >= 2 && after.me[i] < 2) {
                items.push(`gives up ${pointName(i)}`);
            }
        }
        // Back-checker play
        const startBack = sum(start.me, 19, 25), afterBack = sum(after.me, 19, 25);
        const ran = hops.filter(([f, t]) => f >= 19 && t <= 18 && t >= 1).length;
        if (ran > 0 && afterBack < startBack) items.push(ran > 1 ? 'runs back checkers out' : 'runs a back checker');
        if (start.me[24] >= 2 && after.me[24] === 1 && hops.some(([f, t]) => f === 24 && t >= 19)) {
            items.push('splits the back checkers');
            concepts.add('splitting');
        }
        // Slots (a single checker on an empty key point)
        for (let i = 2; i <= 8; i++) {
            if (after.me[i] === 1 && start.me[i] === 0 && start.opp[i] === 0) items.push(`slots ${pointName(i)}`);
        }
        // Blots tidied up (moved to safety rather than covered in place)
        const tidied = [];
        for (let i = 1; i <= 18; i++) if (start.me[i] === 1 && after.me[i] === 0) tidied.push(i);
        if (tidied.length && !items.some(t => t.startsWith('runs'))) {
            items.push(`brings the ${tidied.length > 1 ? 'blots' : 'blot'} on ${list(tidied.map(i => pointName(i)))} to safety`);
        }
        const off = checkersOff(after, 'me') - checkersOff(start, 'me');
        if (off > 0) items.push(`bears off ${plural(off, 'checker')}`);
        // Builders coming down
        const fromMid = hops.filter(([f, t]) => f === 13 && t >= 7 && t <= 12).length;
        if (fromMid > 0 && !items.some(s => s.startsWith('makes'))) {
            items.push(fromMid > 1 ? 'brings down builders from the midpoint' : 'brings a builder down from the midpoint');
            concepts.add('builders');
        }
        if (!items.length) items.push(`just moves checkers (${String(moveStr).replace(/\*/g, '').toLowerCase()}) without making a point, hitting, or fixing a blot`);
        return { text: items, after, hits: res.hits, valid: res.valid, concepts: [...concepts] };
    }

    // ------------------------------------------------------------------
    // Big-picture game plan
    // ------------------------------------------------------------------
    function gamePlan(start) {
        const f = features(start);
        const lead = f.pips.opp - f.pips.me; // after it's my roll: positive = I'm ahead
        const leadPct = f.pips.me ? Math.round(lead * 100 / f.pips.me) : 0;
        const lines = [];
        const concepts = [];
        let type;
        const raceLine = lead === 0 ?
            `The race is dead even (${f.pips.me}–${f.pips.opp}).` :
            `You are ${lead > 0 ? 'ahead' : 'behind'} in the race by ${Math.abs(lead)} pips (${f.pips.me} vs ${f.pips.opp}, about ${Math.abs(leadPct)}%).`;

        if (!f.contact) {
            type = 'race';
            lines.push('Pure race: no contact left, so only pips and bear-off efficiency matter.');
            lines.push(raceLine);
            concepts.push('race');
        } else if (f.oppOnBar > 0 && f.homePoints.length >= 2 && f.oppHomePoints.length <= 3) {
            type = 'blitz';
            lines.push(`Attacking position: the opponent has ${plural(f.oppOnBar, 'checker')} on the bar against your ${f.homePoints.length}-point board, while their own board is weak. Keep up the pressure: a closeout wins lots of gammons.`);
            concepts.push('blitz', 'entering');
        } else if (f.myPrime.len >= 4 && f.trappedOpp > 0) {
            type = 'prime';
            lines.push(`Priming game: your ${f.myPrime.len}-point block (${f.myPrime.end}→${f.myPrime.start}) traps ${plural(f.trappedOpp, 'opponent checker')}. Keep the block and roll it forward.`);
            concepts.push('prime');
        } else if (f.oppPrime.len >= 4 && f.trappedMe > 0) {
            type = 'primed';
            lines.push(`You are being primed: their ${f.oppPrime.len}-point block holds ${plural(f.trappedMe, 'of your checkers', 'of your checkers')}. Escaping, anchoring and timing are the main issues.`);
            concepts.push('prime', 'timing');
        } else if (f.anchors.length >= 2 && lead < -40) {
            type = 'backgame';
            lines.push('Back game: you hold two points in their home board and are far behind. You need timing to keep your board until a shot comes.');
            concepts.push('timing', 'anchor');
        } else if (f.anchors.length >= 1 && lead < -10) {
            type = 'holding';
            lines.push(`Holding game: your anchor on ${pointName(f.anchors[f.anchors.length - 1])} keeps you in it while you're behind. Wait for a shot as they come home.`);
            concepts.push('holdingGame');
        } else if (f.backCheckers === 0 && f.oppBackCheckers > 0) {
            type = 'bearin';
            lines.push('Your back checkers are out; the opponent still holds checkers back. Bring your checkers home safely and avoid shots.');
            concepts.push('bearoffContact');
        } else if (lead >= 15) {
            type = 'running';
            lines.push('You lead the race, so contact mostly helps the opponent. Prioritise safety and getting your back checkers home.');
            concepts.push('runningGame');
        } else if (f.pips.me >= 145 && f.pips.opp >= 145) {
            type = 'opening';
            lines.push('Early game. The goals are to make key points (5, 4, bar), bring builders into play, and get your back checkers moving or anchored.');
            concepts.push('keyPoints');
        } else {
            type = 'middle';
            lines.push('Middle game with contact on both sides. Structure (points made, blocks) and safety decide most plays.');
        }
        if (type !== 'race') lines.push(raceLine);
        if (f.oppHomePoints.length >= 4) {
            lines.push(`Careful: they have a ${f.oppHomePoints.length}-point home board, so getting hit now is expensive (you would fail to enter on ${rollsTxt(Math.pow(f.oppHomePoints.length, 2))}).`);
        }
        return { type, lines, concepts, features: f, lead, leadPct };
    }

    // ------------------------------------------------------------------
    // Compare two plays from the same starting position
    // ------------------------------------------------------------------
    function compareMoves(start, bestStr, otherStr, ctx = {}) {
        const plan = ctx.plan || gamePlan(start);
        const B = describeMove(start, bestStr);
        const O = describeMove(start, otherStr);
        const fB = features(B.after), fO = features(O.after);
        const sB = ctx.shotsBest || shotAnalysis(B.after);
        const sO = shotAnalysis(O.after);
        const reasons = [];
        const add = (weight, html, concepts) => reasons.push({ weight, html: html.replace(/\{O\}/g, oName).replace(/\{Oc\}/g, cap(oName)), concepts: concepts || [] });
        const oName = ctx.otherName || 'your play';
        const oppBoard = fB.oppHomePoints.length;

        // --- Shots / safety
        const dShots = sO.total - sB.total;
        if (Math.abs(dShots) >= 3) {
            const worse = dShots > 0 ? sO : sB;
            const blotDetail = Object.entries(worse.perBlot)
                .filter(([, v]) => v.count > 0)
                .sort((a, b) => b[1].count - a[1].count)
                .slice(0, 3)
                .map(([pt, v]) => `the blot on ${pointName(+pt)} is hit by ${describeRolls(v.rolls)} (${v.count} rolls)`);
            const costNote = [];
            if (oppBoard >= 3) costNote.push(`they have a ${oppBoard}-point board, so a hit really hurts`);
            if (plan.lead >= 15) costNote.push('you are ahead in the race and would throw that lead away');
            const worseF = dShots > 0 ? fO : fB;
            if (worseF.anchors.some(a => a <= 21) && oppBoard < 3) costNote.push('the anchor you hold makes a hit less dangerous');
            if (dShots > 0) {
                add(Math.min(10, dShots / 3) * (oppBoard >= 3 ? 1.4 : 1),
                    `<b>Safety.</b> {Oc} leaves <b>${rollsTxt(sO.total)}</b> that hit you; the best play leaves ${sB.total ? rollsTxt(sB.total) : 'no shots at all'}. ` +
                    (blotDetail.length ? cap(blotDetail.join('; ')) + '. ' : '') +
                    (costNote.length ? cap(costNote.join(', and ')) + '.' : ''),
                    ['shots', 'safety']);
            } else {
                // What does the risk buy? Slots on key points that can be covered next turn.
                const gains = [];
                const extra = [];
                for (let i = 2; i <= 8; i++) {
                    if (B.after.me[i] === 1 && start.me[i] === 0 && O.after.me[i] < 2) {
                        const cv = coverRolls(B.after, i);
                        const missed = sB.perBlot[i] ? 36 - sB.perBlot[i].count : 36;
                        gains.push(`if they miss (${missed}/36), you cover ${pointName(i)} with ${rollsTxt(cv.count)} next turn`);
                        extra.push(i === 5 ? 'goldenPoint' : 'keyPoints');
                    }
                }
                if (fB.builders > fO.builders) gains.push(`it has more builders working (${fB.builders} vs ${fO.builders})`);
                add(Math.min(8, -dShots / 4) + (gains.length ? 2 : 0),
                    `<b>The best play takes more risk on purpose.</b> It leaves ${rollsTxt(sB.total)} to hit ({O}: ${rollsTxt(sO.total)}). ` +
                    (blotDetail.length ? cap(blotDetail.join('; ')) + '. ' : '') +
                    (gains.length ? 'The payoff: ' + list(gains) + '. ' : 'What it gains is worth more than the risk. ') +
                    (oppBoard <= 1 ? 'Their home board is weak, so being hit now costs little. That makes this the right moment to be bold.' : ''),
                    ['safety', 'shots', 'builders'].concat(extra));
            }
        }
        if (sO.total > 0 && sO.sumOfParts > sO.total + 3 && Object.keys(sO.perBlot).length >= 2 && dShots >= 3) {
            add(1, `The blots in {O} partly <i>duplicate</i> each other (${sO.sumOfParts} hits if counted separately, ${sO.total} rolls in total), but it is still too many.`, ['duplication']);
        }
        if (sO.doubleHits - sB.doubleHits >= 4) {
            add(3, `{Oc} also allows ${rollsTxt(sO.doubleHits)} that hit <b>two</b> of your checkers. Double hits are how gammons get lost.`, ['gammons', 'shots']);
        }

        // --- Hitting
        const hB = B.hits.length, hO = O.hits.length;
        if (hB > hO) {
            const dance = danceCount(B.after);
            const pipsGained = B.hits.reduce((s, h) => s + h, 0); // a checker hit on my point h had travelled h pips
            add(5 + 2 * (hB - hO),
                `<b>Hit!</b> The best play hits${hB > 1 ? ' twice' : ''}, which costs the opponent about ${pipsGained} pips and half a turn.` +
                (dance > 0 ? ` Against your ${fB.homePoints.length}-point board they stay on the bar on ${rollsTxt(dance)}.` : '') +
                (hO === 0 ? ' {Oc} lets them off the hook.' : ''),
                ['hitting', dance >= 9 ? 'entering' : 'blitz']);
        } else if (hO > hB) {
            add(4,
                `<b>The hit in {O} isn't worth it here.</b> It cost you ${dShots > 0 ? `return shots (${rollsTxt(sO.total)})` : 'structure'}` +
                (oppBoard >= 3 ? ` against their ${oppBoard}-point board` : '') + '. The quieter play keeps more value.',
                ['hitting', 'safety']);
        }

        // --- Points made
        const madeB = fB.myPoints.filter(p => !fO.myPoints.includes(p) && p <= 18);
        const madeO = fO.myPoints.filter(p => !fB.myPoints.includes(p) && p <= 18);
        const pointValue = (p) => ({ 5: 6, 4: 5, 7: 4.5, 6: 4, 3: 3, 8: 3, 2: 2, 9: 2 }[p] || 1);
        if (madeB.length) {
            const best = madeB.sort((a, b) => pointValue(b) - pointValue(a))[0];
            const w = pointValue(best) * (fB.oppBackCheckers > 0 ? 1 : 0.4);
            add(w,
                `<b>Structure.</b> The best play owns ${list(madeB.map(p => pointName(p)))}, and {O} doesn't.` +
                (best === 5 ? ' The 5-point is the single most valuable point.' :
                    best === 7 || best === 4 ? ' It blocks the opponent\'s back checkers and builds toward a prime.' : ''),
                [best === 5 ? 'goldenPoint' : 'keyPoints']);
        }
        if (madeO.length && !madeB.length) {
            add(1.5, `{Oc} makes ${list(madeO.map(p => pointName(p)))}, which is good, but the cost elsewhere is higher.`, ['keyPoints']);
        }

        // --- Prime
        if (fB.myPrime.len - fO.myPrime.len >= 1 && fB.myPrime.len >= 3) {
            add(2 + (fB.myPrime.len - fO.myPrime.len) * 1.5,
                `<b>Priming.</b> The best play gives you a ${fB.myPrime.len}-point block (${fB.myPrime.end}→${fB.myPrime.start}) against ${fO.myPrime.len} for {O}.` +
                (fB.trappedOpp ? ` It traps ${plural(fB.trappedOpp, 'checker')} behind it.` : ''),
                ['prime']);
        } else if (fO.myPrime.len - fB.myPrime.len >= 1 && fO.myPrime.len >= 3) {
            add(1, `{Oc} has the longer block (${fO.myPrime.len} vs ${fB.myPrime.len} points), but that matters less here than what the best play gains.`, ['prime']);
        }

        // --- Home board / entering
        if (fB.homePoints.length > fO.homePoints.length && (fB.oppOnBar > 0 || fB.oppBlots.length)) {
            const d1 = danceCount(B.after), d2 = danceCount(O.after);
            add(2 + (fB.oppOnBar > 0 ? 2 : 0),
                `<b>Home board.</b> ${fB.homePoints.length} home points vs ${fO.homePoints.length}.` +
                (fB.oppOnBar > 0 ? ` From the bar the opponent fails to enter on ${rollsTxt(d1)} instead of ${rollsTxt(d2)}.` : ' That makes any future hit much stronger.'),
                ['entering']);
        }

        // --- Anchors / back checkers
        const advB = fB.anchors.filter(a => a <= 22), advO = fO.anchors.filter(a => a <= 22);
        if (advB.length > advO.length) {
            add(3, `<b>Anchor.</b> The best play holds ${list(advB.filter(a => !advO.includes(a)).map(a => pointName(a, { anchor: true })))}. An anchor is a safe landing spot in their board, so you can come in from the bar and later play more boldly.`, ['anchor']);
        } else if (advO.length > advB.length && plan.lead >= 0) {
            add(1, '{Oc} keeps an extra anchor, but you are not behind in the race, so you don\'t need it as much as the best play\'s other gains.', ['anchor', 'runningGame']);
        }
        if (fO.backCheckers > fB.backCheckers && plan.lead >= 5 && fB.contact) {
            add(2.5, `<b>Getting out.</b> You're ahead in the race, and the best play leaves ${plural(fB.backCheckers, 'checker')} back instead of ${fO.backCheckers}. When you lead, every checker left behind is a liability.`, ['runningGame']);
        }
        if (fB.backCheckers > fO.backCheckers && plan.lead < -10) {
            add(2, `<b>Staying back.</b> You're behind in the race, so you need contact. The best play keeps ${plural(fB.backCheckers, 'checker')} back for later shots.`, ['holdingGame', 'timing']);
        }

        // --- Flexibility
        if (fB.builders - fO.builders >= 2 && fB.contact) {
            add(1.5 + (fB.builders - fO.builders) * 0.4,
                `<b>Builders.</b> The best play has ${fB.builders} spare checkers aimed at open home/bar points vs ${fO.builders} for {O}, so more rolls make a good point next turn.`,
                ['builders']);
        }
        const newStacks = fO.stacks.filter(p => O.after.me[p] > start.me[p] && B.after.me[p] < O.after.me[p]);
        if (newStacks.length) {
            add(1.5, `<b>Stacking.</b> {Oc} piles ${O.after.me[newStacks[0]]} checkers on ${pointName(newStacks[0])}; those extra checkers don't do any work.`, ['stacking']);
        }

        // --- Race / bear-off
        if (!fB.contact && !fO.contact) {
            const offB = fB.meOff, offO = fO.meOff;
            if (offB > offO) add(5, `<b>Bear-off.</b> The best play takes ${plural(offB - offO, 'more checker')} off. In a race, a checker off is almost always worth more than smoothing your distribution.`, ['race']);
            const gapsB = homeGaps(B.after), gapsO = homeGaps(O.after);
            if (gapsO > gapsB) add(2, `<b>Distribution.</b> {Oc} leaves ${gapsO} gaps in your home board (the best play: ${gapsB}). Gaps mean wasted rolls during the bear-off.`, ['race']);
            const lowB = lowStack(B.after), lowO = lowStack(O.after);
            if (lowO > lowB + 1) add(1.5, '<b>Wastage.</b> {Oc} piles checkers on low points; pips spent getting there are wasted in the bear-off.', ['race']);
        }

        // --- Engine probabilities (qualitative)
        const ib = ctx.bestItem, io = ctx.otherItem;
        if (ib && io) {
            const dGamWin = ib.MeGam - io.MeGam;
            const dGamLoss = io.AdGam - ib.AdGam;
            const dWin = ib.MeWin - io.MeWin;
            const bits = [];
            if (amount(dWin)) bits.push(`wins ${amount(dWin)} ${dWin > 0 ? 'more' : 'fewer'} games`);
            if (amount(dGamWin)) bits.push(`wins ${amount(dGamWin)} ${dGamWin > 0 ? 'more' : 'fewer'} gammons`);
            if (amount(dGamLoss)) bits.push(`${dGamLoss > 0 ? 'loses' : 'risks'} ${amount(dGamLoss)} ${dGamLoss > 0 ? 'fewer' : 'more'} gammons`);
            if (bits.length) {
                const gammonPart = Math.abs(dGamWin) + Math.abs(dGamLoss);
                const gammonDriven = gammonPart >= 0.02 && gammonPart > Math.abs(dWin);
                add(gammonDriven ? 2.5 : 0.5,
                    `<b>Where the value comes from:</b> compared with {O}, the best play ${list(bits)}.` +
                    (gammonDriven ? ' Here the difference is mostly about <i>gammons</i>, not just winning.' : ''),
                    gammonDriven ? ['gammons'] : []);
            }
        }

        reasons.sort((a, b) => b.weight - a.weight);
        return { best: B, other: O, shotsBest: sB, shotsOther: sO, reasons, plan };
    }

    function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

    function homeGaps(p) {
        let highest = 0;
        for (let i = 6; i >= 1; i--) if (p.me[i] > 0) { highest = i; break; }
        let gaps = 0;
        for (let i = 1; i < highest; i++) if (p.me[i] === 0) gaps++;
        return gaps;
    }

    function lowStack(p) { return p.me[1] + p.me[2]; }

    // ------------------------------------------------------------------
    // Top-level: build the tutor's explanation
    // ------------------------------------------------------------------
    // args: { positionId, hints:[{move, eq, MeWin, MeGam, ...}], userMove, userRank, focusIndex }
    function explain(args) {
        const start = decodePositionId(args.positionId);
        if (!start || !args.hints || !args.hints.length) return null;
        const hints = args.hints;
        const best = hints[0];
        const plan = gamePlan(start);
        const shotsBest = shotAnalysis(applyMove(start, best.move).pos);

        let otherMove, otherItem, rank, eqLoss, mode;
        if (typeof args.focusIndex === 'number' && args.focusIndex > 0 && hints[args.focusIndex]) {
            mode = 'focus';
            rank = args.focusIndex + 1;
            otherItem = hints[args.focusIndex];
            otherMove = otherItem.move;
            eqLoss = parseFloat(otherItem.eq) || 0;
        } else if (args.userMove && args.userRank !== 1) {
            mode = 'user';
            rank = args.userRank;
            otherItem = rank > 0 ? hints[rank - 1] : null;
            otherMove = otherItem ? otherItem.move : args.userMove;
            eqLoss = otherItem ? (parseFloat(otherItem.eq) || 0) : null;
        } else {
            mode = 'correct';
            if (hints[1]) {
                rank = 2;
                otherItem = hints[1];
                otherMove = otherItem.move;
                eqLoss = parseFloat(otherItem.eq) || 0;
            }
        }

        const bestDesc = describeMove(start, best.move);
        const bestSlots = [];
        for (let i = 2; i <= 8; i++) {
            if (bestDesc.after.me[i] === 1 && start.me[i] === 0 && start.opp[i] === 0) bestSlots.push({ point: i, cover: coverRolls(bestDesc.after, i).count });
        }
        const out = { plan, mode, best: bestDesc, bestSlots, shotsBest, start, bestMoveLabel: best.move };
        if (otherMove) {
            const otherName = mode === 'user' ? 'your play' : (mode === 'correct' ? 'the runner-up' : 'this option');
            out.cmp = compareMoves(start, best.move, otherMove, { plan, shotsBest, bestItem: best, otherItem, otherName });
            out.otherMove = otherMove;
            out.otherLabel = otherMove;
            out.rank = rank;
            out.eqLoss = eqLoss;
            out.severity = eqLoss === null ? { key: 'unranked', label: 'Outside the engine\'s top 10, so likely a serious error' } : severity(eqLoss);
        }
        return out;
    }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
    }

    function renderHtml(ex, opts = {}) {
        if (!ex) return '';
        const best = ex.best;
        const h = [];
        const conceptKeys = new Set(ex.plan.concepts);
        h.push('<div class="tutor">');

        // Verdict
        if (ex.mode === 'correct') {
            h.push(`<div class="tutor-verdict tutor-good">✓ ${esc(opts.userMove ? 'You found the best play' : 'Best play')}: <b>${esc(ex.bestMoveLabel || '')}</b></div>`);
        } else if (ex.cmp) {
            const who = ex.mode === 'user' ? 'Your play' : `Option #${ex.rank}`;
            h.push(`<div class="tutor-verdict tutor-sev-${ex.severity.key}">${esc(who)} <b>${esc(ex.otherLabel || ex.otherMove)}</b>: ${esc(ex.severity.label)}.<br/>Best: <b>${esc(ex.bestMoveLabel || '')}</b></div>`);
        }

        // Big picture
        h.push('<div class="tutor-section"><div class="tutor-h">The big picture</div>');
        h.push('<p>' + ex.plan.lines.map(esc).join(' ') + '</p></div>');

        // What the best move does
        h.push('<div class="tutor-section"><div class="tutor-h">What the best play does</div><p>');
        h.push(esc(cap(list(best.text))) + '.');
        if (ex.shotsBest.total > 0) {
            h.push(` It leaves ${esc(rollsTxt(ex.shotsBest.total))} that hit (${esc(describeRolls(ex.shotsBest.hittingRolls))}).`);
        } else if (ex.plan.features.contact) {
            h.push(' It leaves no shots.');
        }
        (ex.bestSlots || []).forEach(sl => {
            h.push(` If the slot on ${esc(pointName(sl.point))} survives, ${esc(rollsTxt(sl.cover))} cover it next turn.`);
        });
        h.push('</p></div>');
        best.concepts.forEach(c => conceptKeys.add(c));

        // Why
        if (ex.cmp) {
            const title = ex.mode === 'correct' ? `Why it beats the runner-up (${ex.otherLabel || ex.otherMove})` : 'Why it is better than ' + (ex.mode === 'user' ? 'yours' : 'this option');
            h.push(`<div class="tutor-section"><div class="tutor-h">${esc(title)}</div>`);
            if (ex.mode !== 'correct') {
                h.push(`<p class="tutor-sub">${ex.mode === 'user' ? 'Your play' : 'This option'} ${esc(list(ex.cmp.other.text))}.</p>`);
            }
            const top = ex.cmp.reasons.slice(0, 4);
            if (top.length) {
                h.push('<ul>' + top.map(r => `<li>${r.html}</li>`).join('') + '</ul>');
                top.forEach(r => r.concepts.forEach(c => conceptKeys.add(c)));
            } else if (ex.severity && (ex.severity.key === 'equal' || ex.severity.key === 'tiny')) {
                h.push('<p>The two plays are nearly identical in value. Neither leaves more shots or builds better structure. This is a matter of fine judgement, not a principle you need to learn.</p>');
            } else {
                h.push('<p>The difference is subtle: the two plays don\'t differ in shots, points made, or race. The engine sees long-term effects, like where your spare checkers end up and which rolls play well next turn. Try both on the board and compare the positions.</p>');
            }
            h.push('</div>');
        }

        // Concepts
        const cards = [...conceptKeys].filter(k => CONCEPTS[k]).slice(0, 3);
        if (cards.length) {
            h.push('<div class="tutor-section"><div class="tutor-h">Concepts to remember</div>');
            cards.forEach(k => {
                h.push(`<details class="tutor-concept"><summary>${esc(CONCEPTS[k].title)}</summary><p>${esc(CONCEPTS[k].text)}</p></details>`);
            });
            h.push('</div>');
        }
        h.push('</div>');
        return h.join('');
    }

    const api = {
        decodePositionId, parseMove, applyMove, generatePlays, shotAnalysis, danceCount, describeRolls,
        features, gamePlan, describeMove, compareMoves, explain, renderHtml, severity, flip, pipCount,
        CONCEPTS, emptyPos
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else global.BGTutor = api;
})(typeof window !== 'undefined' ? window : globalThis);
