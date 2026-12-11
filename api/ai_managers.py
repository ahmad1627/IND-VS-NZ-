"""Human-intelligence AI fantasy managers for South Africa vs Bangladesh T20I Series.

Generates 10 distinct Pakistani fantasy managers with unique cricketing minds,
realistic names and team names, and match-by-match adaptive XI, Captain (2X),
Vice-Captain (1.5X), and 3X Power Booster selections.
"""
from collections import Counter
import hashlib
import json
import sys

ROLES = ('WK', 'BAT', 'AR', 'BOWL')
MINIMUM = (1, 3, 1, 3)
MAXIMUM = (4, 6, 4, 6)

# Domain-informed T20I player skill profiles (matched by player name).
# Used purely to give each AI mind realistic cricket intuition; unknown/newly-added
# players gracefully fall back to role-based defaults.
PLAYER_PROFILES = {
    # South Africa
    'Lhuan-dré Pretorius':    {'base': 83, 'pp_bat': 1.0, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.2, 'diff': 0.3},
    'Dewald Brevis':          {'base': 87, 'pp_bat': 0.7, 'spin': 0.2, 'pace': 0.0, 'death': 0.0, 'finisher': 0.7, 'diff': 0.2},
    'Jordan Hermann':         {'base': 78, 'pp_bat': 0.9, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.2, 'diff': 0.6},
    'Tristan Stubbs':         {'base': 88, 'pp_bat': 0.2, 'spin': 0.2, 'pace': 0.0, 'death': 0.0, 'finisher': 1.0, 'diff': 0.1},
    'Connor Esterhuizen':     {'base': 73, 'pp_bat': 0.5, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.4, 'diff': 0.9},
    'Sinethemba Qeshile':     {'base': 72, 'pp_bat': 0.3, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.5, 'diff': 0.9},
    'JJ Basson':              {'base': 71, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.5, 'finisher': 0.0, 'diff': 1.0},
    'Donovan Ferreira':       {'base': 82, 'pp_bat': 0.1, 'spin': 0.4, 'pace': 0.0, 'death': 0.2, 'finisher': 0.9, 'diff': 0.4},
    'Eathan Bosch':           {'base': 77, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.6, 'finisher': 0.4, 'diff': 0.6},
    'Duan Jansen':            {'base': 79, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.7, 'finisher': 0.2, 'diff': 0.5},
    'Prenelan Subrayen':      {'base': 76, 'pp_bat': 0.0, 'spin': 0.9, 'pace': 0.0, 'death': 0.2, 'finisher': 0.3, 'diff': 0.7},
    'Bjorn Fortuin':          {'base': 84, 'pp_bat': 0.0, 'spin': 1.0, 'pace': 0.0, 'death': 0.3, 'finisher': 0.1, 'diff': 0.2},
    'Nqobani Mokoena':        {'base': 73, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.7, 'finisher': 0.0, 'diff': 0.9},
    'Nqaba Peter':            {'base': 78, 'pp_bat': 0.0, 'spin': 1.0, 'pace': 0.0, 'death': 0.4, 'finisher': 0.0, 'diff': 0.6},
    'Gerald Coetzee':         {'base': 84, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 1.0, 'death': 0.9, 'finisher': 0.1, 'diff': 0.3},
    # Bangladesh
    'Litton Das':             {'base': 85, 'pp_bat': 1.0, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.2, 'diff': 0.1},
    'Parvez Hossain Emon':    {'base': 76, 'pp_bat': 0.9, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.2, 'diff': 0.7},
    'Towhid Hridoy':          {'base': 86, 'pp_bat': 0.3, 'spin': 0.1, 'pace': 0.0, 'death': 0.0, 'finisher': 0.8, 'diff': 0.2},
    'Najmul Hossain Shanto':  {'base': 82, 'pp_bat': 0.7, 'spin': 0.1, 'pace': 0.0, 'death': 0.0, 'finisher': 0.3, 'diff': 0.3},
    'Tanzid Hasan':           {'base': 80, 'pp_bat': 1.0, 'spin': 0.0, 'pace': 0.0, 'death': 0.0, 'finisher': 0.2, 'diff': 0.4},
    'Ariful Islam':           {'base': 72, 'pp_bat': 0.2, 'spin': 0.2, 'pace': 0.0, 'death': 0.0, 'finisher': 0.6, 'diff': 0.9},
    'Mahedi Hasan':           {'base': 83, 'pp_bat': 0.1, 'spin': 1.0, 'pace': 0.0, 'death': 0.3, 'finisher': 0.5, 'diff': 0.3},
    'Saif Hassan':            {'base': 75, 'pp_bat': 0.5, 'spin': 0.3, 'pace': 0.0, 'death': 0.0, 'finisher': 0.3, 'diff': 0.8},
    'Shamim Hossain':         {'base': 77, 'pp_bat': 0.1, 'spin': 0.2, 'pace': 0.0, 'death': 0.0, 'finisher': 0.8, 'diff': 0.6},
    'Nasum Ahmed':            {'base': 79, 'pp_bat': 0.0, 'spin': 1.0, 'pace': 0.0, 'death': 0.2, 'finisher': 0.0, 'diff': 0.5},
    'Taskin Ahmed':           {'base': 86, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 1.0, 'death': 0.9, 'finisher': 0.0, 'diff': 0.2},
    'Mustafizur Rahman':      {'base': 87, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 1.0, 'finisher': 0.0, 'diff': 0.1},
    'Khaled Ahmed':           {'base': 74, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.5, 'finisher': 0.0, 'diff': 0.8},
    'Rishad Hossain':         {'base': 82, 'pp_bat': 0.0, 'spin': 1.0, 'pace': 0.0, 'death': 0.4, 'finisher': 0.4, 'diff': 0.4},
    'Ripon Mondol':           {'base': 73, 'pp_bat': 0.0, 'spin': 0.0, 'pace': 0.9, 'death': 0.6, 'finisher': 0.0, 'diff': 0.9},
}

# 10 Pakistani AI Managers with distinct names, team names, and human-like cricket minds.
AI_MANAGERS = [
    {
        'key': 'ai_hamza_tariq',
        'full_name': 'Hamza Tariq',
        'fantasy_team_name': 'Lahore Qalandars Legends',
        'email': 'hamza.tariq@cricketpk.com',
        'strategy': 'Pace & All-Rounder Aggressor',
        'booster_match': 1,
        'team_bias': {'SA': 3.5, 'BAN': 0.0},
        'role_bias': {'WK': 0.0, 'BAT': 0.5, 'AR': 8.0, 'BOWL': 6.0},
        'weights': {'pace': 12.0, 'death': 8.0, 'spin': 1.0, 'pp_bat': 3.0, 'finisher': 6.0, 'diff': 1.0},
        'form_weight': 0.20,
    },
    {
        'key': 'ai_zainab_malik',
        'full_name': 'Zainab Malik',
        'fantasy_team_name': 'Karachi Kings Strikers',
        'email': 'zainab.malik@cricketpk.com',
        'strategy': 'South Africa Top-Order & Pace Core',
        'booster_match': 2,
        'team_bias': {'SA': 10.0, 'BAN': -2.0},
        'role_bias': {'WK': 3.0, 'BAT': 7.5, 'AR': 4.0, 'BOWL': 2.0},
        'weights': {'pace': 2.0, 'death': 4.0, 'spin': 9.0, 'pp_bat': 8.0, 'finisher': 4.0, 'diff': -1.0},
        'form_weight': 0.25,
    },
    {
        'key': 'ai_bilal_ahmed',
        'full_name': 'Bilal Ahmed',
        'fantasy_team_name': 'Peshawar Zalmi Titans',
        'email': 'bilal.ahmed@cricketpk.com',
        'strategy': 'Balanced Captaincy Anchors',
        'booster_match': 1,
        'team_bias': {'SA': 2.0, 'BAN': 2.0},
        'role_bias': {'WK': 5.0, 'BAT': 5.0, 'AR': 5.0, 'BOWL': 5.0},
        'weights': {'pace': 4.0, 'death': 5.0, 'spin': 5.0, 'pp_bat': 7.0, 'finisher': 4.0, 'diff': 0.0},
        'form_weight': 0.15,
    },
    {
        'key': 'ai_ayesha_siddiqui',
        'full_name': 'Ayesha Siddiqui',
        'fantasy_team_name': 'Islamabad United Hawks',
        'email': 'ayesha.siddiqui@cricketpk.com',
        'strategy': 'Mystery Spin & Middle-Overs Control',
        'booster_match': 3,
        'team_bias': {'SA': 2.5, 'BAN': 3.0},
        'role_bias': {'WK': 2.0, 'BAT': 4.0, 'AR': 6.5, 'BOWL': 7.0},
        'weights': {'pace': 0.0, 'death': 3.0, 'spin': 15.0, 'pp_bat': 2.0, 'finisher': 5.0, 'diff': 2.0},
        'form_weight': 0.22,
    },
    {
        'key': 'ai_usman_farooq',
        'full_name': 'Usman Farooq',
        'fantasy_team_name': 'Multan Sultans Royals',
        'email': 'usman.farooq@cricketpk.com',
        'strategy': 'Bangladesh Spin & Value Contrarian',
        'booster_match': 2,
        'team_bias': {'SA': -1.5, 'BAN': 9.5},
        'role_bias': {'WK': 3.0, 'BAT': 4.5, 'AR': 6.0, 'BOWL': 4.5},
        'weights': {'pace': 5.0, 'death': 6.0, 'spin': 6.0, 'pp_bat': 6.0, 'finisher': 5.0, 'diff': 4.0},
        'form_weight': -0.05,
    },
    {
        'key': 'ai_saadullah_khan',
        'full_name': 'Saadullah Khan',
        'fantasy_team_name': 'Quetta Gladiators Force',
        'email': 'saadullah.khan@cricketpk.com',
        'strategy': 'Death-Over Wickets & Finishers',
        'booster_match': 1,
        'team_bias': {'SA': 3.0, 'BAN': 1.5},
        'role_bias': {'WK': 0.0, 'BAT': 2.0, 'AR': 6.0, 'BOWL': 8.5},
        'weights': {'pace': 7.0, 'death': 14.0, 'spin': 2.0, 'pp_bat': 1.0, 'finisher': 12.0, 'diff': 2.5},
        'form_weight': 0.18,
    },
    {
        'key': 'ai_hira_nadeem',
        'full_name': 'Hira Nadeem',
        'fantasy_team_name': 'Rawalpindi Express XI',
        'email': 'hira.nadeem@cricketpk.com',
        'strategy': 'Powerplay Openers & New-Ball Strike',
        'booster_match': 3,
        'team_bias': {'SA': 3.0, 'BAN': 2.0},
        'role_bias': {'WK': 4.0, 'BAT': 7.0, 'AR': 2.0, 'BOWL': 6.0},
        'weights': {'pace': 10.0, 'death': 3.0, 'spin': 1.0, 'pp_bat': 14.0, 'finisher': 1.0, 'diff': 3.0},
        'form_weight': 0.20,
    },
    {
        'key': 'ai_fawad_raza',
        'full_name': 'Fawad Raza',
        'fantasy_team_name': 'Sialkot Stallions Elite',
        'email': 'fawad.raza@cricketpk.com',
        'strategy': 'Dual-Keeper & Four All-Rounders',
        'booster_match': 2,
        'team_bias': {'SA': 2.0, 'BAN': 2.5},
        'role_bias': {'WK': 10.0, 'BAT': 1.0, 'AR': 10.5, 'BOWL': 2.0},
        'weights': {'pace': 4.0, 'death': 4.0, 'spin': 5.0, 'pp_bat': 5.0, 'finisher': 6.0, 'diff': 1.5},
        'form_weight': 0.15,
    },
    {
        'key': 'ai_maham_javed',
        'full_name': 'Maham Javed',
        'fantasy_team_name': 'Faisalabad Wolves Pro',
        'email': 'maham.javed@cricketpk.com',
        'strategy': 'Form & Venue Pitch Tactician',
        'booster_match': 1,
        'team_bias': {'SA': 4.0, 'BAN': 1.0},
        'role_bias': {'WK': 2.5, 'BAT': 5.5, 'AR': 5.5, 'BOWL': 4.5},
        'weights': {'pace': 5.0, 'death': 6.0, 'spin': 6.0, 'pp_bat': 6.0, 'finisher': 5.0, 'diff': 0.5},
        'form_weight': 0.45,
    },
    {
        'key': 'ai_daniyal_sheikh',
        'full_name': 'Daniyal Sheikh',
        'fantasy_team_name': 'Gujranwala Giants XI',
        'email': 'daniyal.sheikh@cricketpk.com',
        'strategy': 'High-Ceiling Differential Maverick',
        'booster_match': 3,
        'team_bias': {'SA': 1.0, 'BAN': 4.0},
        'role_bias': {'WK': 2.0, 'BAT': 5.0, 'AR': 5.5, 'BOWL': 5.5},
        'weights': {'pace': 5.0, 'death': 5.0, 'spin': 5.0, 'pp_bat': 5.0, 'finisher': 6.0, 'diff': 15.0},
        'form_weight': 0.10,
    },
]


def _deterministic_jitter(manager_key, match_id, player_id):
    digest = hashlib.sha256(f'{manager_key}:{match_id}:{player_id}'.encode()).hexdigest()
    # Maps deterministically to [-2.5, +2.5] so Match 1/2/3 lineups evolve naturally.
    return ((int(digest[:8], 16) % 501) - 250) / 100.0


def _venue_bias(venue, profile):
    v = (venue or '').lower()
    if 'kimberley' in v:
        return 4.0 * profile['pp_bat'] + 3.0 * profile['finisher']
    if 'benoni' in v:
        return 4.5 * profile['pace'] + 2.5 * profile['death']
    if 'centurion' in v:
        return 5.0 * profile['spin'] + 2.0 * profile['finisher']
    return 0.0


def _score_player_for_mind(player, manager, match_id, venue, prev_stats):
    pid = player['id']
    name = player['name']
    team = player['team']
    role = player['role']

    profile = PLAYER_PROFILES.get(name, {
        'base': 74, 'pp_bat': 0.3, 'spin': 0.3, 'pace': 0.3, 'death': 0.3, 'finisher': 0.3, 'diff': 0.4
    })
    score = float(profile['base'])

    # Live squad & leadership signals
    if player.get('playing_xi_confirmed') is True:
        score += 12.0
    if player.get('is_captain') is True:
        score += 3.5
    if player.get('is_vice_captain') is True:
        score += 2.0

    # Manager's unique team, role, and skill preferences
    score += manager['team_bias'].get(team, 0.0)
    score += manager['role_bias'].get(role, 0.0)
    for trait, weight in manager['weights'].items():
        score += profile.get(trait, 0.0) * weight

    # Venue & pitch reading
    score += _venue_bias(venue, profile)

    # Match-to-match form adaptation from earlier matches in the series
    recent_pts = float(prev_stats.get(str(pid), prev_stats.get(pid, 0.0)) or 0.0)
    if recent_pts != 0.0:
        # Cap extreme single-match swings while rewarding real form
        capped = max(-30.0, min(120.0, recent_pts))
        score += capped * manager['form_weight']

    # Deterministic per-match tactical variation
    score += _deterministic_jitter(manager['key'], match_id, pid)
    return round(score, 4)


def _valid_xi(ids, pool):
    if len(ids) != 11 or len(set(ids)) != 11 or any(i not in pool for i in ids):
        return False
    rc = Counter(pool[i]['role'] for i in ids)
    tc = Counter(pool[i]['team'] for i in ids)
    return all(MINIMUM[j] <= rc[r] <= MAXIMUM[j] for j, r in enumerate(ROLES)) and len(tc) == 2 and max(tc.values()) <= 7


def _best_xi_for_mind(pool, scores):
    teams = sorted({p['team'] for p in pool.values()})
    if len(teams) != 2:
        return []
    states = {(0, 0, 0, 0, 0): (0.0, ())}
    for pid, player in sorted(pool.items()):
        ri = ROLES.index(player['role'])
        is_team_a = int(player['team'] == teams[0])
        pscore = scores[pid]
        nxt = dict(states)
        for state, (total_score, ids) in states.items():
            total = sum(state[:4])
            ac = state[4] + is_team_a
            if total >= 11 or state[ri] >= MAXIMUM[ri] or ac > 7 or (total + 1 - ac) > 7:
                continue
            c = list(state)
            c[ri] += 1
            c[4] = ac
            key = tuple(c)
            cand = (total_score + pscore, ids + (pid,))
            if key not in nxt or cand[0] > nxt[key][0]:
                nxt[key] = cand
        states = nxt

    legal = [v for v in states.values() if _valid_xi(v[1], pool)]
    return list(max(legal, key=lambda v: v[0])[1]) if legal else []


def _select_team_for_manager(manager, pool, match_id, match_number, venue, prev_stats, already_used_booster):
    scores = {pid: _score_player_for_mind(p, manager, match_id, venue, prev_stats) for pid, p in pool.items()}
    xi = _best_xi_for_mind(pool, scores)
    if len(xi) != 11:
        return None

    # Rank selected XI by manager's conviction score (slight preference for BAT/AR/WK for C/VC)
    def captain_priority(pid):
        role_bonus = 1.5 if pool[pid]['role'] in ('BAT', 'AR', 'WK') else 0.0
        return (scores[pid] + role_bonus, scores[pid], -pid)

    ranked_for_c = sorted(xi, key=captain_priority, reverse=True)
    captain_id = ranked_for_c[0]
    vice_captain_id = ranked_for_c[1]

    # Deploy 3X Booster on the manager's designated match (once per series, never on C or VC)
    booster_id = None
    power_booster_role = None
    if not already_used_booster and int(match_number) == int(manager['booster_match']):
        remaining = [pid for pid in xi if pid not in (captain_id, vice_captain_id)]
        if remaining:
            booster_id = max(remaining, key=lambda pid: (scores[pid], -pid))
            power_booster_role = '3X'

    return {
        'key': manager['key'],
        'full_name': manager['full_name'],
        'fantasy_team_name': manager['fantasy_team_name'],
        'email': manager['email'],
        'strategy': manager['strategy'],
        'player_ids': xi,
        'captain_id': captain_id,
        'vice_captain_id': vice_captain_id,
        'booster_id': booster_id,
        'power_booster_role': power_booster_role,
    }


def generate_ai_teams(payload):
    match = payload.get('match') or {}
    match_id = match.get('id')
    match_number = match.get('match_number', 1)
    venue = match.get('venue', '')
    raw_players = payload.get('players') or []
    prev_stats = payload.get('previous_stats') or {}
    used_boosters = payload.get('used_boosters') or {}

    pool = {}
    for p in raw_players:
        if not isinstance(p, dict):
            continue
        if p.get('active') is False or p.get('availability_status') == 'OUT':
            continue
        elig = p.get('match_eligibility')
        if isinstance(elig, list) and match_id is not None and match_id not in elig:
            continue
        if p.get('role') not in ROLES:
            continue
        pool[int(p['id'])] = p

    teams = []
    for manager in AI_MANAGERS:
        already_used = bool(used_boosters.get(manager['key']))
        team = _select_team_for_manager(
            manager=manager,
            pool=pool,
            match_id=match_id,
            match_number=match_number,
            venue=venue,
            prev_stats=prev_stats,
            already_used_booster=already_used,
        )
        if team:
            teams.append(team)

    return {
        'match_id': match_id,
        'match_number': match_number,
        'managers_count': len(AI_MANAGERS),
        'teams': teams,
    }


if __name__ == '__main__':
    try:
        data = json.load(sys.stdin)
        print(json.dumps(generate_ai_teams(data)))
    except Exception as exc:
        print(json.dumps({'error': str(exc), 'teams': []}))
        sys.exit(1)
