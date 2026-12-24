import competition from '../../../api/_lib/competition.json';

export const { teams, title, series, format, timezone } = competition;
export const [home, away] = Object.keys(teams);
export const pairing = Object.values(teams).join(' vs ');
