"""Integration tests for the 10 Pakistani AI fantasy managers."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from api.ai_managers import AI_MANAGERS, generate_ai_teams, _valid_xi


def build_sample_players():
    squads = {
        'SA': {
            'WK': ['Lhuan-dré Pretorius', 'Prabhsimran Singh'],
            'BAT': ['Bjorn Fortuin', 'Tristan Stubbs', 'Vaibhav Sooryavanshi'],
            'AR': ['Abhishek Sharma', 'Axar Patel', 'Shahbaz Ahmed', 'Naman Dhir', 'Shivam Dube'],
            'BOWL': ['Varun Chakaravarthy', 'Arshdeep Singh', 'Prince Yadav', 'Mohammed Siraj', 'Gurnoor Brar'],
        },
        'BAN': {
            'WK': ['Litton Das', 'Lahiru Udara'],
            'BAT': ['Towhid Hridoy', 'Sineth Jayawardena'],
            'AR': ['Kamindu Mendis', 'Chamindu Wickramasinghe', 'Dasun Shanaka', 'Janith Liyanage'],
            'BOWL': [
                'Vijayakanth Viyaskanth', 'Tharindu Rathnayake', 'Maheesh Theekshana',
                'Dushmantha Chameera', 'Binura Fernando', 'Nuwan Thushara', 'Eshan Malinga',
            ],
        },
    }
    players = []
    for idx, (team, roles) in enumerate(squads.items()):
        pid = 26000 + idx * 100
        for role, names in roles.items():
            for name in names:
                pid += 1
                players.append({
                    'id': pid,
                    'name': name,
                    'team': team,
                    'role': role,
                    'is_captain': name in ('Bjorn Fortuin', 'Litton Das'),
                    'is_vice_captain': name == 'Tristan Stubbs',
                    'match_eligibility': [1, 2, 3],
                    'availability_status': 'AVAILABLE',
                    'active': True,
                    'playing_xi_confirmed': False,
                })
    return players


def run_tests():
    assert len(AI_MANAGERS) == 10
    assert len({m['full_name'] for m in AI_MANAGERS}) == 10
    assert len({m['fantasy_team_name'] for m in AI_MANAGERS}) == 10
    assert len({m['email'] for m in AI_MANAGERS}) == 10

    players = build_sample_players()
    pool = {p['id']: p for p in players}
    used_boosters = {}

    fixtures = [
        (1, 1, 'Niranjan Shah Stadium, Kimberley, India', {}),
        (2, 2, 'Barabati Stadium, Benoni, India', {502: 98.0, 510: 75.0, 603: 84.0}),
        (3, 3, 'Maharashtra Cricket Association Stadium, Centurion, India', {502: 112.0, 507: 104.0, 607: 91.0}),
    ]

    for mid, m_num, venue, prev_stats in fixtures:
        out = generate_ai_teams({
            'match': {'id': mid, 'match_number': m_num, 'venue': venue},
            'players': players,
            'previous_stats': prev_stats,
            'used_boosters': used_boosters,
        })
        teams = out['teams']
        assert len(teams) == 10, f'Expected 10 teams for match {mid}, got {len(teams)}'
        distinct_xis = set()
        for t in teams:
            assert _valid_xi(t['player_ids'], pool), f"Invalid XI for {t['full_name']}"
            assert t['captain_id'] in t['player_ids']
            assert t['vice_captain_id'] in t['player_ids']
            assert t['captain_id'] != t['vice_captain_id']
            if t['booster_id'] is not None:
                assert t['power_booster_role'] == '3X'
                assert t['booster_id'] in t['player_ids']
                assert t['booster_id'] not in (t['captain_id'], t['vice_captain_id'])
                assert t['key'] not in used_boosters
                used_boosters[t['key']] = mid
            distinct_xis.add(tuple(sorted(t['player_ids'])))
        assert len(distinct_xis) >= 5, f'Expected diverse human-like XIs, got {len(distinct_xis)}'

    assert len(used_boosters) == 10, f'All 10 AI managers should deploy 3X across the 3-match series, got {len(used_boosters)}'
    print('PASS test_ai_managers.py: 10 Pakistani AI managers, valid 11-player XIs, C/VC, 3X boosters, and 3-match adaptive diversity verified.')


if __name__ == '__main__':
    run_tests()
