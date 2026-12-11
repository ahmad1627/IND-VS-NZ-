// Shared team color utility for South Africa vs Bangladesh (South Africa vs Bangladesh T20I Series 2026)

export const teamColors = (team) => {
  if (team === 'SA') {
    return 'bg-gradient-to-b from-[#08783E] to-[#01411C] border-[#FFB81C] text-white';
  }
  if (team === 'BAN') {
    return 'bg-gradient-to-b from-[#006A4E] to-[#003C30] border-[#F42A41] text-white';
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
  SA: {
    name: 'South Africa',
    short: 'SA', flag: '🇿🇦', nickname: 'Proteas', colors: 'Green & gold',
    primary: '#08783E',
    dark: '#01411C',
    highlight: '#FFB81C',
    text: '#ffffff',
    border: '#FFB81C',
    gradient: 'linear-gradient(180deg, #08783E 0%, #01411C 100%)',
    pillClass: 'bg-[#08783E] text-white border border-[#FFB81C]'
  },
  BAN: {
    name: 'Bangladesh',
    short: 'BAN', flag: '🇧🇩', nickname: 'Tigers', colors: 'Dark green & red',
    primary: '#006A4E',
    dark: '#003C30',
    border: '#F42A41',
    goldenBorder: '#F42A41',
    text: '#ffffff',
    gradient: 'linear-gradient(180deg, #006A4E 0%, #003C30 100%)',
    pillClass: 'bg-[#006A4E] text-white border-2 border-[#F42A41]'
  }
};
