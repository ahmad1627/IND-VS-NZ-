// Shared team color utility for India vs Sri Lanka (India vs Sri Lanka 2026)

export const teamColors = (team) => {
  if (team === 'IND') {
    return 'bg-[#2563EB] border-[#60A5FA]/70 text-white';
  }
  if (team === 'SL') {
    return 'bg-[#F5C542] border-[#1746A2]/80 text-[#0A1419]';
  }
  // Historical fallbacks
  if (team === 'AUS') {
    return 'bg-[#F5C542] border-emerald-700 text-emerald-950';
  }
  if (team === 'ENG') {
    return 'bg-red-600 border-slate-900 text-white';
  }
  return 'bg-[#20343A] border-[#3E5359] text-[#F3F4EC]';
};

export const teamPillClass = (team) => {
  if (team === 'IND') {
    return 'bg-[#2563EB] text-white border border-[#3B82F6]/60';
  }
  if (team === 'SL') {
    return 'bg-[#F5C542] text-[#0A1419] border border-[#EAB308]';
  }
  return 'bg-[#192A30] text-[#F3F4EC] border border-[#3E5359]';
};

export const teamBadgeStyle = {
  IND: {
    name: 'India',
    short: 'IND',
    primary: '#2563EB',
    dark: '#123478',
    highlight: '#FF9933',
    text: '#ffffff',
    border: '#3B82F6',
    gradient: 'linear-gradient(180deg, #2563EB 0%, #123478 100%)',
    pillClass: 'bg-[#2563EB] text-white border border-[#3B82F6]/70',
  },
  SL: {
    name: 'Sri Lanka',
    short: 'SL',
    primary: '#F5C542',
    dark: '#1746A2',
    border: '#F5C542',
    goldenBorder: '#F5C542',
    text: '#0A1419',
    gradient: 'linear-gradient(180deg, #1746A2 0%, #082567 100%)',
    pillClass: 'bg-[#F5C542] text-[#0A1419] border border-[#EAB308]',
  },
};
