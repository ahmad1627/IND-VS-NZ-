import React from 'react';

export default function InningsConditions({innings, setInnings, teams, result}) {
  if (result === 'NO_RESULT') return null;
  const update = (side, key, value) => setInnings(old => ({
    ...old, [side]: {...old[side], [key]:value}
  }));
  return <details className="p-3 border border-slate-700 rounded text-xs">
    <summary>Shortened innings and adjusted targets</summary>
    {['a','b'].map(side => <div key={side} className="flex flex-wrap gap-3 my-2">
      <strong>{teams[side]}</strong>
      <label>Allocated overs <input type="number" min="1" max="20" className="bg-slate-800 w-16"
        value={innings[side].quota_overs ?? 20} onChange={e=>update(side,'quota_overs',Number(e.target.value))}/></label>
      {result === 'DLS' && <>
        <label>Official NRR runs <input type="number" min="0" className="bg-slate-800 w-16"
          value={innings[side].nrr_runs ?? ''} onChange={e=>update(side,'nrr_runs',e.target.value === '' ? null : Number(e.target.value))}/></label>
        <label>Official NRR overs <input className="bg-slate-800 w-16" placeholder="15.2"
          value={innings[side].nrr_overs ?? ''} onChange={e=>update(side,'nrr_overs',e.target.value)}/></label>
      </>}
    </div>)}
    {result === 'DLS' && <p>Enter the official adjusted runs and overs credited to each innings for net run rate.</p>}
  </details>;
}
