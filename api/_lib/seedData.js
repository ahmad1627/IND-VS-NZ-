const competition = require('./competition.json');
const [team_a, team_b] = Object.keys(competition.teams);

const MATCHES_DATA = competition.fixtures.map(([id, ordinal, match_date, venue, local_start_time], index) => ({
  id,
  match_number: index + 1,
  competition_id: competition.id,
  title: `${ordinal} T20I: ${competition.teams[team_a]} vs ${competition.teams[team_b]}`,
  match_type: `${ordinal} T20I`,
  format: competition.format,
  tournament: competition.series,
  team_a,
  team_b,
  venue,
  match_date,
  local_timezone: competition.timezone,
  local_start_time: local_start_time || '14:30',
  provider: 'CricketData.org',
  provider_match_id: null,
  provider_match_url: null,
  status: 'SCHEDULED',
  is_active: index === 0,
  is_locked: false,
  qualification_pending: false,
  team_selection_disabled: false,
  winner_team: null,
  result: null,
  scorecard_summary: null,
  innings: null,
  score_revision: 0
}));

const sources = {
  SA: 'https://www.icc-cricket.com/news/proteas-seamers-ruled-out-of-bangladesh-white-ball-fixtures',
  BAN: 'https://www.icc-cricket.com/news/bangladesh-lose-duo-to-injury-for-rest-of-south-africa-tour'
};

const squads = {
  SA: [
    ['Lhuan-dré Pretorius', 'WK'],
    ['Dewald Brevis', 'BAT'],
    ['Jordan Hermann', 'BAT'],
    ['Tristan Stubbs', 'BAT'],
    ['Connor Esterhuizen', 'WK'],
    ['Sinethemba Qeshile', 'WK'],
    ['JJ Basson', 'BOWL'],
    ['Donovan Ferreira', 'AR'],
    ['Eathan Bosch', 'AR'],
    ['Duan Jansen', 'BOWL'],
    ['Prenelan Subrayen', 'AR'],
    ['Bjorn Fortuin', 'BOWL'],
    ['Nqobani Mokoena', 'BOWL'],
    ['Nqaba Peter', 'BOWL'],
    ['Gerald Coetzee', 'BOWL']
  ],
  BAN: [
    ['Litton Das', 'WK'],
    ['Parvez Hossain Emon', 'WK'],
    ['Towhid Hridoy', 'BAT'],
    ['Najmul Hossain Shanto', 'BAT'],
    ['Tanzid Hasan', 'BAT'],
    ['Ariful Islam', 'BAT'],
    ['Mahedi Hasan', 'AR'],
    ['Saif Hassan', 'BAT'],
    ['Shamim Hossain', 'BAT'],
    ['Nasum Ahmed', 'BOWL'],
    ['Taskin Ahmed', 'BOWL'],
    ['Mustafizur Rahman', 'BOWL'],
    ['Khaled Ahmed', 'BOWL'],
    ['Rishad Hossain', 'BOWL'],
    ['Ripon Mondol', 'BOWL']
  ]
};

const PLAYERS_DATA = Object.entries(squads).flatMap(([team, squad]) =>
  squad.map(([name, role], index) => ({
    id: (team === 'SA' ? 501 : 601) + index,
    name,
    team,
    role,
    country: competition.teams[team],
    wicketkeeper: role === 'WK',
    is_captain: ['Bjorn Fortuin', 'Litton Das'].includes(name),
    is_vice_captain: name === 'Towhid Hridoy',
    match_eligibility: MATCHES_DATA.map(m => m.id),
    availability_status: name === 'Gerald Coetzee' ? 'OUT' : 'AVAILABLE',
    active: true,
    playing_xi_confirmed: false,
    external_player_id: null,
    photo_url: null,
    last_updated: '2026-12-08T00:00:00.000Z',
    verified_source: sources[team]
  }))
);

const INITIAL_STANDINGS = [team_a, team_b].map(team => ({
  team,
  played: 0,
  won: 0,
  lost: 0,
  tied: 0,
  no_result: 0,
  points: 0,
  nrr: 0
}));

module.exports = {
  COMPETITION_ID: competition.id,
  TEAM_NAMES: competition.teams,
  MATCHES_DATA,
  PLAYERS_DATA,
  INITIAL_STANDINGS
};
