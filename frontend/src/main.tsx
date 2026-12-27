import {useCallback,useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,NavLink,Route,Routes} from 'react-router-dom'
import axios from 'axios'
import {Bar,BarChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts'
import './style.css'

type Scan={id:number;root:string;startedAt:string;status:string;fileCount:number;totalBytes:number;skipped:number}
type F={id:number;name:string;extension:string;path:string;size:number;modified:string;hash:string|null}
const api=axios.create({baseURL:'http://localhost:8080/api'})
const fmt=(b:number)=>b>=1e9?(b/1e9).toFixed(2)+' GB':b>=1e6?(b/1e6).toFixed(1)+' MB':(b/1e3).toFixed(1)+' KB'
const err=(e:any)=>e.response?.data?.message??'Cannot reach the backend or database. Check the backend window.'
const stored=(k:string,d:number)=>Number(localStorage.getItem(k))||d
const busy=(s?:Scan)=>s?.status==='RUNNING'||s?.status==='HASHING'

function Table({files,onTrash,why}:{files:F[];onTrash:(ids:number[])=>void;why?:(f:F)=>string}){
  const [q,setQ]=useState(''),[ext,setExt]=useState(''),[min,setMin]=useState(0),[before,setBefore]=useState(''),[sort,setSort]=useState('size'),[page,setPage]=useState(0),[sel,setSel]=useState<number[]>([])
  const rows=files.filter(f=>f.name.toLowerCase().includes(q.toLowerCase())&&(!ext||f.extension===ext.toLowerCase())&&f.size>=min*1e6&&(!before||f.modified<before))
    .sort((a,b)=>sort==='size'?b.size-a.size:sort==='name'?a.name.localeCompare(b.name):a.modified.localeCompare(b.modified))
  const pages=Math.max(1,Math.ceil(rows.length/25)),p=Math.min(page,pages-1)
  return <div className="card space-y-3">
    <div className="flex flex-wrap gap-2">
      <input placeholder="Search by name" value={q} onChange={e=>setQ(e.target.value)}/>
      <input placeholder="Extension" className="w-28" value={ext} onChange={e=>setExt(e.target.value)}/>
      <input type="number" min={0} aria-label="Minimum MB" title="Minimum size in MB" className="w-24" value={min} onChange={e=>setMin(+e.target.value)}/>
      <input type="date" title="Modified before" value={before} onChange={e=>setBefore(e.target.value)}/>
      <select value={sort} onChange={e=>setSort(e.target.value)}><option value="size">Largest first</option><option value="name">Name</option><option value="date">Oldest first</option></select>
      <button disabled={!sel.length||sel.length>20} onClick={()=>{if(confirm(`Move ${sel.length} file(s) to the Recycle Bin?\n\n`+files.filter(f=>sel.includes(f.id)).map(f=>f.path).join('\n'))){onTrash(sel);setSel([])}}}>Move {sel.length} to Recycle Bin</button>
    </div>
    {!rows.length?<p>No files match.</p>:<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th/><th>File</th><th>Size</th><th>Modified</th></tr></thead><tbody>
      {rows.slice(p*25,p*25+25).map(f=><tr key={f.id}><td><input type="checkbox" aria-label={'Select '+f.name} checked={sel.includes(f.id)} onChange={()=>setSel(sel.includes(f.id)?sel.filter(i=>i!==f.id):[...sel,f.id])}/></td>
        <td><b>{f.name}</b><div className="opacity-70">{f.path}</div>{why&&<div>{why(f)}</div>}</td><td>{fmt(f.size)}</td><td>{f.modified.slice(0,10)}</td></tr>)}
    </tbody></table></div>}
    <div className="flex gap-3 items-center"><button disabled={p===0} onClick={()=>setPage(p-1)}>Previous</button>Page {p+1} of {pages}<button disabled={p>=pages-1} onClick={()=>setPage(p+1)}>Next</button></div>
  </div>
}

function App(){
  const [scans,setScans]=useState<Scan[]>([]),[picked,setPicked]=useState<number>(),[files,setFiles]=useState<F[]>([]),[folder,setFolder]=useState(''),[msg,setMsg]=useState(''),[db,setDb]=useState('Checking')
  const [big,setBig]=useState(stored('big',100)),[age,setAge]=useState(stored('age',180)),[dark,setDark]=useState(!!localStorage.getItem('dark'))
  const scan=scans.find(s=>s.id===picked)??scans[0]
  const load=useCallback(()=>api.get<Scan[]>('/scans').then(r=>{setScans(r.data);setDb('Connected')}).catch(e=>{setDb('Unavailable');setMsg(err(e))}),[])
  const loadFiles=useCallback(()=>{if(scan&&!busy(scan))api.get<F[]>(`/scans/${scan.id}/files`).then(r=>setFiles(r.data)).catch(e=>setMsg(err(e)));else setFiles([])},[scan?.id,scan?.status])
  useEffect(()=>{load()},[load])
  useEffect(()=>{loadFiles()},[loadFiles])
  useEffect(()=>{if(!busy(scan))return;const t=setInterval(load,1000);return()=>clearInterval(t)},[scan?.status,load])
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('dark',dark?'1':'');localStorage.setItem('big',String(big));localStorage.setItem('age',String(age))},[dark,big,age])
  const start=()=>api.post<Scan>('/scans',{folder}).then(r=>{setPicked(r.data.id);setMsg('Scan started');load()}).catch(e=>setMsg(err(e)))
  const trash=(ids:number[])=>api.post<string[]>(`/scans/${scan!.id}/trash`,{ids}).then(r=>{setMsg(r.data.join('. '));loadFiles()}).catch(e=>setMsg(err(e)))
  const groups:Record<string,F[]>={};files.forEach(f=>{if(f.hash)(groups[f.hash]??=[]).push(f)})
  const dupGroups=Object.values(groups).filter(g=>g.length>1),dups=dupGroups.flat()
  const extra=new Set(dupGroups.flatMap(g=>g.slice(1).map(f=>f.id)))
  const large=files.filter(f=>f.size>=big*1e6),old=files.filter(f=>Date.now()-Date.parse(f.modified)>age*864e5)
  const rec=files.filter(f=>extra.has(f.id)||large.includes(f)||old.includes(f))
  const why=(f:F)=>[extra.has(f.id)&&'Extra copy of identical content',large.includes(f)&&`At least ${big} MB`,old.includes(f)&&`Not modified in ${age} days`].filter(Boolean).join('; ')
  const sum=(key:(f:F)=>string)=>{const m:Record<string,number>={};files.forEach(f=>m[key(f)]=(m[key(f)]??0)+f.size);return Object.entries(m).map(([name,b])=>({name,MB:+(b/1e6).toFixed(2)})).sort((a,b)=>b.MB-a.MB).slice(0,8)}
  const category=(f:F)=>Object.entries({Images:'jpg jpeg png gif webp',Video:'mp4 mkv mov avi',Audio:'mp3 wav flac',Documents:'pdf doc docx txt xlsx pptx',Archives:'zip rar 7z'}).find(([,v])=>v.split(' ').includes(f.extension))?.[0]??'Other'
  const chart=(title:string,data:{name:string;MB:number}[])=><div className="card"><h2>{title} (MB)</h2><ResponsiveContainer height={220}><BarChart data={data}><XAxis dataKey="name" stroke="currentColor"/><YAxis stroke="currentColor"/><Tooltip/><Bar dataKey="MB" fill="var(--accent)"/></BarChart></ResponsiveContainer></div>
  const history=<div className="card overflow-x-auto"><table className="w-full text-sm"><tbody>{scans.map(s=><tr key={s.id}><td>{new Date(s.startedAt).toLocaleString()}</td><td>{s.root}</td><td>{s.fileCount} files, {fmt(s.totalBytes)}</td><td>{s.status}</td><td><button onClick={()=>setPicked(s.id)}>View</button></td></tr>)}</tbody></table>{!scans.length&&<p>No scans yet. Start one from Scan files.</p>}</div>
  const table=(list:F[],reason?:(f:F)=>string)=><Table files={list} onTrash={trash} why={reason}/>
  const nav=[['/','Dashboard'],['/scan','Scan files'],['/files','All files'],['/duplicates','Duplicates'],['/large','Large files'],['/old','Old files'],['/recommendations','Recommendations'],['/history','Scan history'],['/settings','Settings']]
  return <div className="md:flex min-h-screen">
    <nav className="card md:w-56 flex md:flex-col gap-1 overflow-x-auto"><b className="p-2">Digital Declutter</b>{nav.map(([to,l])=><NavLink key={to} to={to} className={({isActive})=>'p-2 rounded whitespace-nowrap '+(isActive?'font-bold underline':'')}>{l}</NavLink>)}</nav>
    <main className="flex-1 p-4 md:p-8 space-y-4 min-w-0">
      {msg&&<div role="status" className="card">{msg} <button onClick={()=>setMsg('')}>Dismiss</button></div>}
      {scan&&<p className="text-sm">Showing {scan.root}: {scan.status}, {scan.fileCount} files, {scan.skipped} skipped{busy(scan)&&<progress className="ml-3"/>}</p>}
      <Routes>
        <Route path="/" element={<><h1 className="text-2xl font-semibold">Take control of your digital space</h1><NavLink to="/scan" className="underline">Start a scan</NavLink>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{[['Files scanned',files.length],['Storage analyzed',fmt(files.reduce((t,f)=>t+f.size,0))],['Duplicate files',dups.length],['Large files',large.length],['Old files',old.length],['Duplicate savings',fmt(dupGroups.reduce((t,g)=>t+g[0].size*(g.length-1),0))]].map(([l,v])=><div key={l} className="card">{l}<div className="text-2xl font-semibold">{v}</div></div>)}</div>
          <div className="grid lg:grid-cols-2 gap-3">{chart('By category',sum(category))}{chart('By extension',sum(f=>f.extension))}{chart('Largest folders',sum(f=>f.path.split(/[\\/]/).slice(-2,-1)[0]))}</div>{history}</>}/>
        <Route path="/scan" element={<form className="card space-y-3" onSubmit={e=>{e.preventDefault();start()}}><p>Paste the full path of a folder on the computer running the backend. Subfolders are included, up to 20,000 files.</p><input required className="w-full" placeholder="D:\Photos" value={folder} onChange={e=>setFolder(e.target.value)}/><button disabled={busy(scan)}>Start scan</button></form>}/>
        <Route path="/files" element={table(files)}/>
        <Route path="/duplicates" element={dups.length?<>{dupGroups.map(g=><div key={g[0].hash}><h2>{g.length} identical copies, {fmt(g[0].size)} each</h2>{table(g)}</div>).slice(0,50)}</>:<p>No duplicates found.</p>}/>
        <Route path="/large" element={table(large)}/>
        <Route path="/old" element={<><p>Based on last-modified date, not last opened.</p><select value={age} onChange={e=>setAge(+e.target.value)}>{[30,90,180,365].map(d=><option key={d} value={d}>{d} days</option>)}</select>{table(old)}</>}/>
        <Route path="/recommendations" element={table(rec,why)}/>
        <Route path="/history" element={history}/>
        <Route path="/settings" element={<div className="card space-y-3"><label className="block">Large file threshold (MB) <input type="number" min={1} value={big} onChange={e=>setBig(Math.max(1,+e.target.value))}/></label><label className="block">Old file age (days) <input type="number" min={1} value={age} onChange={e=>setAge(Math.max(1,+e.target.value))}/></label><button onClick={()=>setDark(!dark)}>Use {dark?'light':'dark'} theme</button><p>Database: {db} <button onClick={load}>Recheck</button></p></div>}/>
      </Routes>
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
