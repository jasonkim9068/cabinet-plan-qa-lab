import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { clean, duplicate } from './samples.js';
import './style.css';

function Blueprint(){
  return <svg viewBox="0 0 280 168" aria-hidden="true"><defs><pattern id="draft" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M 12 0 L 0 0 0 12" fill="none" stroke="#47594e" strokeWidth=".65"/></pattern></defs>
  <rect width="280" height="168" fill="url(#draft)"/><g fill="none" stroke="#a9c0af" strokeWidth="2"><path d="M43 44H169V129H43ZM179 44H235V104H179Z"/><path d="M51 53H160V75H51Z M52 80V120H72V80Z M187 53H227V68H187Z"/><path d="M83 53v22m26-22v22m26-22v22m52 2h40v21h-40z"/><path strokeWidth="1" d="M43 35v-12m126 12V23M43 28h126m10 7V23m56 12V23m-56 5h56M35 44H25m10 85H25m5-85v85m149-12h56"/></g><g fill="#d1dbc8" fontSize="11" fontFamily="monospace"><text x="82" y="102">KITCHEN</text><text x="192" y="96">BATH</text></g></svg>
}
function App(){
 const [files,setFiles]=useState([]),[result,setResult]=useState(null),[problem,setProblem]=useState(''),[busy,setBusy]=useState(false),[sample,setSample]=useState('');
 const input=useRef(null), revision=useRef(0);
 function replace(next,label=''){ revision.current++; setFiles(next);setResult(null);setProblem('');setSample(label);setBusy(false); }
 async function upload(list){
   replace([]); const id=revision.current;
   if(list.length>8 || list.some(f=>f.size>250000 || !/\.xml$/i.test(f.name))){setProblem('Choose up to 8 .xml files, each no larger than 250 KB.');return;}
   try { const next=await Promise.all(list.map(async f=>({name:f.name,xml:await f.text()}))); if(id===revision.current) replace(next); }
   catch { if(id===revision.current) setProblem('A file could not be read. Please select it again.'); }
 }
 async function preview(){
   const id=++revision.current; setBusy(true);setResult(null);setProblem('');
   try { const r=await fetch('/api/preview',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({files})});
     if(!r.ok)throw new Error(); const x=await r.json(); if(id===revision.current)setResult(x);
   } catch {if(id===revision.current)setProblem('Could not validate these plans. Check that the local server is running and try again.');}
   finally {if(id===revision.current)setBusy(false);}
 }
 function download(){ if(!result?.outputXml)return;
   const url=URL.createObjectURL(new Blob([result.outputXml],{type:'application/xml'})); const link=document.createElement('a');link.href=url;link.download='merged-cabinet-plan.xml';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <><header><div className="brand"><span className="mark">◫</span> Cabinet Plan QA Lab</div><span className="env"><i></i> Synthetic demo</span></header>
 <main><section className="intro"><div><div className="eyebrow">MANUFACTURING / PLAN REVIEW</div><h1>Review the merge.</h1><p>Verify each room before exporting one combined cabinet plan.</p></div><div className="blueprint"><Blueprint/></div></section>
 <div className="work"><section className="left" aria-labelledby="inputs"><div className="eyebrow">01 / INPUT</div><h2 id="inputs">Source plans</h2>
 <p className="muted">Use 2–8 XML plans in the demo schema.</p>
 <input aria-label="Choose XML files" ref={input} type="file" accept=".xml,text/xml,application/xml" multiple hidden onChange={e=>{const l=[...e.target.files]; e.target.value=''; if(l.length)void upload(l);}}/>
 <button className="upload" onClick={()=>input.current.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault(); void upload([...e.dataTransfer.files]);}}><span aria-hidden="true">↑</span><strong>Choose XML files</strong><small>or drop them here</small></button>
 <div className="sample"><span>Load a sample</span><div><button aria-pressed={sample==='Clean'} onClick={()=>replace(clean,'Clean')}>Valid plans</button><button aria-pressed={sample==='Duplicate'} onClick={()=>replace(duplicate,'Duplicate')}>Duplicate room</button></div></div>
 {files.length>0 && <ul className="files">{files.map((f,i)=><li key={i}><span>{f.name}</span><button aria-label={'Remove '+f.name} onClick={()=>replace(files.filter((_,idx)=>idx!==i))}>×</button></li>)}</ul>}
 <button className="primary" disabled={files.length<2||busy} onClick={preview}>{busy?'Validating…':'Preview merge'}</button>
 {problem&&<p role="alert" className="error">{problem}</p>}</section>
 <section className="right" aria-labelledby="review"><div className="eyebrow">02 / VALIDATE</div><div className="reviewhead"><h2 id="review">Merge preview</h2><button disabled={!result?.outputXml} onClick={download}>Export XML ↓</button></div>
 <div aria-live="polite">{!result ? <div className="empty"><span>⟐</span><strong>No preview yet</strong><p>Select source plans and run a preview.</p></div> : <>
 <p className={'status '+(result.issues.length?'bad':'good')}>{result.issues.length?'Export blocked · '+result.issues.length+' issue(s)':'Ready to export · '+result.rooms.length+' rooms'}</p>
 {result.issues.length>0 && <ul className="issues">{result.issues.map((x,i)=><li key={i}><strong>{x.message}</strong><small>{[x.rule,x.file,x.line?'Line '+x.line:null].filter(Boolean).join(' · ')}</small></li>)}</ul>}
 {result.rooms.length>0&&<div className="tablewrap"><table><thead><tr><th>Room / source</th><th>Measurements (mm)</th><th>Finish</th><th>Change</th></tr></thead><tbody>{result.rooms.map(r=><tr key={r.name}><td><strong>{r.name}</strong><small>{r.source}</small></td><td>{r.widthMm} × {r.heightMm}</td><td>{r.finish||'—'}</td><td>{r.change}</td></tr>)}</tbody></table></div>}</>}</div></section></div>
 <footer>Original demo format · No external services · Source files remain unchanged</footer></main></>;
}
createRoot(document.getElementById('root')).render(<App/>);