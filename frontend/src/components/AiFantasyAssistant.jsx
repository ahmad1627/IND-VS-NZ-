import React, { useEffect, useRef, useState } from 'react';
import { Zap, Crown } from 'lucide-react';
import { teamColors } from '../utils/teamColors';

export default function AiFantasyAssistant({players, selected, match, locked, busy, onApply}) {
  const [result,setResult]=useState(null), [loading,setLoading]=useState(false), [error,setError]=useState('');
  const request=useRef(null);
  const publicPlayers=players.filter(p=>p.active!==false && p.availability_status!=='OUT').map(({id,name,team,role,active,availability_status,playing_xi_confirmed})=>({id,name,team,role,active,availability_status,playing_xi_confirmed}));
  const signature=JSON.stringify([match?.id,publicPlayers,selected.map(p=>p.id)]);
  useEffect(()=>{setResult(null);setError('');setLoading(false);return ()=>{const prior=request.current;request.current=null;prior?.abort();};},[signature]);
  if (!match || !players.length || import.meta.env.VITE_AI_ENABLED==='false') return null;
  async function analyze(){
    request.current?.abort();const controller=new AbortController();request.current=controller;
    setLoading(true);setError('');setResult(null);
    const timeout=setTimeout(()=>controller.abort(),6500);
    try{
      const base=(import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/,'');
      const response=await fetch(`${base}/ai-recommend`,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({players:publicPlayers,selected_ids:selected.map(p=>p.id)})});
      if(!response.ok)throw Error('AI recommendations are temporarily unavailable. You can still build your XI manually.');
      const data=await response.json();
      if(request.current===controller&&!controller.signal.aborted)setResult({data,signature});
    }catch(e){if(request.current===controller)setError(controller.signal.aborted?'AI request timed out or was cancelled. Try again.':e.message);}
    finally{clearTimeout(timeout);if(request.current===controller)setLoading(false);}
  }
  const data=result?.signature===signature?result.data:null;
  const byId=new Map(players.map(p=>[p.id,p]));
  const row=(id,label)=> <div key={label} className="bg-[#0A1419] border border-[#2A3C40] rounded-lg p-2"><span className="block text-[10px] text-[#E8AC67] font-bold uppercase">{label}</span><strong className="text-xs text-[#F3F4EC]">{byId.get(id)?.name||'Unavailable'}</strong></div>;
  const leaders=(l)=><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{row(l.captain_id,'Captain · 2×')}{row(l.vice_captain_id,'Vice-captain · 1.5×')}</div>;
  return <section aria-label="AI Fantasy Intelligence" className="rounded-xl border border-[#2A3C40] bg-[#111F24] p-4 sm:p-5 space-y-3">
    <div className="flex items-center gap-3"><div className="rounded-lg bg-[#192A30] border border-[#2A3C40] text-[#C7EF69] p-2.5 sm:p-3 shrink-0"><Zap size={20}/></div><div className="flex-1"><h2 className="text-[#F3F4EC] font-bold text-sm sm:text-base">AI Fantasy Intelligence</h2><p className="text-[#A5B4B0] text-xs">Python-powered XI, leadership and smart picks</p></div></div>
    <p className="text-xs text-[#A5B4B0]">Optional recommendations based on eligible squad roles and confirmed playing XI status. No guaranteed performance or automatic team submission.</p>
    <button type="button" disabled={loading||busy} onClick={analyze} className="w-full rounded-lg bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] font-bold py-3 text-sm disabled:opacity-50 flex items-center justify-center gap-2"><Zap size={16}/>{loading?'Analyzing squad…':'Analyze & suggest best XI'}</button>
    {error&&<p role="alert" className="text-xs text-rose-300">{error}</p>}
    {data&&<div className="space-y-4" aria-live="polite">
      <div className="text-xs text-[#A5B4B0] border border-[#2A3C40] bg-[#0A1419] rounded-lg p-3"><strong className="text-[#C7EF69]">Evidence coverage: {data.coverage}/{data.eligible_count} eligible players</strong><p className="mt-1">{data.snapshot} Other players use role-based fallback; absence of data does not mean poor form.</p>{data.sources?.map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer" className="underline mr-3 text-[#3B82F6]">Source {i+1}</a>)}</div>
      {data.suggested_xi?.length===11 ? <><h3 className="font-bold text-sm text-[#F3F4EC]">Suggested XI</h3><div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5">{data.suggested_xi.map(id=>{const p=byId.get(id);if(!p)return null;return <div key={id} className="flex items-center gap-2 rounded-lg p-2 border border-[#2A3C40] bg-[#0A1419]"><span className={`w-8 h-8 shrink-0 rounded-full border flex items-center justify-center text-[10px] font-bold ${teamColors(p.team)}`}>{p.role}</span><span className="text-xs text-[#F3F4EC]">{p.name}</span></div>;})}</div>{data.suggested_leadership&&leaders(data.suggested_leadership)}<button type="button" disabled={locked||busy||!data.suggested_leadership} onClick={()=>onApply(data.suggested_xi,data.suggested_leadership)} className="w-full rounded-lg border border-[#C7EF69] text-[#C7EF69] hover:bg-[#C7EF69] hover:text-[#0B1709] font-bold py-2 text-xs disabled:opacity-40">Apply XI & leadership to draft</button></> : <p className="text-xs text-[#E8AC67]">No legal XI can be formed from the current eligible pool.</p>}
      {data.draft_leadership&&<><h3 className="text-sm font-bold text-[#F3F4EC] flex gap-2"><Crown size={16} className="text-[#E8AC67]"/>Best leadership for your current XI</h3>{leaders(data.draft_leadership)}<button type="button" disabled={locked||busy} onClick={()=>onApply(selected.map(p=>p.id),data.draft_leadership)} className="w-full rounded-lg border border-[#E8AC67] text-[#E8AC67] hover:bg-[#E8AC67] hover:text-[#0B1709] font-bold py-2 text-xs disabled:opacity-40">Apply C / VC suggestion to draft</button></>}
      {locked&&<p className="text-xs text-[#E8AC67]">Read-only preview. Team selection is not open.</p>}
      <details className="border border-[#2A3C40] bg-[#0A1419] p-3 rounded-lg"><summary className="cursor-pointer text-sm font-bold text-[#F3F4EC]">Smart picks by role & evidence</summary><div className="space-y-2 mt-3">{Object.entries(data.picks||{}).map(([role,picks])=><div key={role}><strong className="text-xs text-[#C7EF69]">{role}</strong>{picks.map(p=><p key={p.id} className="text-xs text-[#A5B4B0] mt-1"><strong className="text-[#F3F4EC]">{p.name}</strong> — {p.evidence}</p>)}</div>)}</div></details>
    </div>}
  </section>;
}
