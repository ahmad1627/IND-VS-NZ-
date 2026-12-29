const competition = require('./competition.json');
const [team_a, team_b] = Object.keys(competition.teams);
const MATCHES_DATA = competition.fixtures.map(([id, ordinal, match_date, venue], index) => ({
  id, match_number: index + 1, competition_id: competition.id,
  title: `${competition.teams[team_a]} vs ${competition.teams[team_b]} — ${ordinal} T20I`,
  match_type: 'T20I', format: competition.format, tournament: competition.series,
  team_a, team_b, venue, match_date, local_timezone: competition.timezone, local_start_time: '19:00',
  provider: 'CricketData.org', provider_match_id: null, provider_match_url: null,
  status: 'SCHEDULED', is_active: index === 0, is_locked: false, qualification_pending: false,
  team_selection_disabled: false, winner_team: null, result: null, scorecard_summary: null, innings: null, score_revision: 0
}));
const sources = {
  IND: 'https://www.bcci.tv/news/article/indias-squads-for-muthoot-fincorp-white-ball-series-against-sl-announced',
  SL: 'https://www.icc-cricket.com/news/sri-lanka-name-white-ball-squads-for-india-tour'
};
const squads = {
  IND: { WK: ['Ishan Kishan','Prabhsimran Singh'], BAT: ['Shreyas Iyer','Tilak Varma','Vaibhav Sooryavanshi'],
    AR: ['Abhishek Sharma','Axar Patel','Shahbaz Ahmed','Naman Dhir','Shivam Dube'],
    BOWL: ['Varun Chakaravarthy','Arshdeep Singh','Prince Yadav','Mohammed Siraj','Gurnoor Brar'] },
  SL: { WK: ['Kusal Mendis','Lahiru Udara'], BAT: ['Pathum Nissanka','Sineth Jayawardena'],
    AR: ['Kamindu Mendis','Chamindu Wickramasinghe','Dasun Shanaka','Janith Liyanage'],
    BOWL: ['Vijayakanth Viyaskanth','Tharindu Rathnayake','Maheesh Theekshana','Dushmantha Chameera','Binura Fernando','Nuwan Thushara','Eshan Malinga'] }
};
const PLAYERS_DATA = Object.entries(squads).flatMap(([team, roles], index) => {
  let id = 26000 + index * 100;
  return Object.entries(roles).flatMap(([role,names]) => names.map(name => ({
    id: ++id, name, team, role, country: competition.teams[team], wicketkeeper: role === 'WK',
    is_captain: ['Shreyas Iyer','Kusal Mendis'].includes(name), is_vice_captain: name === 'Tilak Varma',
    match_eligibility: MATCHES_DATA.map(m => m.id), availability_status: 'AVAILABLE',
    active: true, playing_xi_confirmed: false, external_player_id: null, photo_url: null,
    last_updated: '2026-12-08T00:00:00.000Z', verified_source: sources[team]
  })));
});
const INITIAL_STANDINGS = [team_a,team_b].map(team => ({team, played:0, won:0, lost:0, tied:0, no_result:0, points:0, nrr:0}));
module.exports = { COMPETITION_ID: competition.id, MATCHES_DATA, PLAYERS_DATA, INITIAL_STANDINGS };
