// Shared team color utility for India vs Sri Lanka (India vs Sri Lanka 2026)

export const teamColors = (team) => {
  if (team === 'IND') {
    return 'bg-gradient-to-b from-[#2563EB] to-[#123478] border-[#FF9933] text-white';
  }
  if (team === 'SL') {
    return 'bg-gradient-to-b from-[#1746A2] to-[#082567] border-[#F5C542] text-white';
  }
  // Historical fallbacks
  if (team === 'AUS') {
    return 'bg-gradient-to-b from-yellow-300 to-amber-500 border-emerald-700 text-emerald-950';
  }
  if (team === 'ENG') {
    return 'bg-gradient-to-b from-red-500 to-red-700 border-slate-900 text-white';
  }
  return 'bg-slate-700 border-slate-400 text-white';
};

export const teamBadgeStyle = {
  IND: {
    name: 'India',
    short: 'IND',
    primary: '#2563EB',
    dark: '#123478',
    highlight: '#FF9933',
    text: '#ffffff',
    border: '#FF9933',
    gradient: 'linear-gradient(180deg, #2563EB 0%, #123478 100%)',
    pillClass: 'bg-[#2563EB] text-white border border-[#FF9933]'
  },
  SL: {
    name: 'Sri Lanka',
    short: 'SL',
    primary: '#1746A2',
    dark: '#082567',
    border: '#F5C542',
    goldenBorder: '#F5C542',
    text: '#ffffff',
    gradient: 'linear-gradient(180deg, #1746A2 0%, #082567 100%)',
    pillClass: 'bg-[#1746A2] text-white border-2 border-[#F5C542]'
  }
};
