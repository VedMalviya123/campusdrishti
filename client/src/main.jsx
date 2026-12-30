import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, Archive, Bell, Building2, CheckCircle2, ChevronRight, ClipboardList, FileText, Gauge, GraduationCap, LayoutDashboard, LogOut, Plus, Search, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
async function call(path, options = {}) {
  const token = localStorage.getItem("cd_token");
  const response = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
const moneyDate = v => v ? new Date(v).toLocaleDateString() : "—";
function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("cd_user")); } catch { return null; } });
  const [page, setPage] = useState("overview");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState({ email: "admin@hbtu.demo", password: "ChangeMe!12345" });
  const [stats, setStats] = useState({});
  const [assets, setAssets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [search, setSearch] = useState("");
  const [assetForm, setAssetForm] = useState({ assetCode: "", name: "", category: "Equipment", location: "", condition: "Good" });
  const [requestForm, setRequestForm] = useState({ title: "", description: "", category: "Infrastructure", location: "" });
  const [collegeForm, setCollegeForm] = useState({ name: "", code: "", city: "Kanpur", state: "Uttar Pradesh" });
  const [evidenceForm, setEvidenceForm] = useState({ criterion: "Infrastructure", title: "", description: "", status: "Available" });

  const role = user?.role;
  const nav = useMemo(() => role === "superadmin" ? [["overview","Platform overview",Gauge],["colleges","Colleges",Building2]] :
    role === "student" ? [["overview","My campus",LayoutDashboard],["requests","My requests",ClipboardList],["new-request","Raise a request",Plus]] :
    role === "maintenance" ? [["overview","Overview",LayoutDashboard],["requests","Assigned requests",Wrench],["assets","Assets",Archive]] :
    [["overview","Overview",LayoutDashboard],["assets","Asset register",Archive],["requests","Student requests",ClipboardList],["priority","AI priority engine",Sparkles],["evidence","Accreditation evidence",FileText]], [role]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        if (role === "superadmin") {
          const [s, c] = await Promise.all([call("/super/overview"), call("/super/colleges")]); setStats(s); setColleges(c);
        } else {
          const [s, r] = await Promise.all([call("/dashboard"), call("/requests")]); setStats(s); setRequests(r);
          if (role !== "student") setAssets(await call("/assets"));
          if (role === "admin") {
            const [e, p] = await Promise.all([call("/evidence"), call("/priority-suggestions")]); setEvidence(e); setSuggestions(p.suggestions || []);
          }
        }
      } catch (e) { setNotice(e.message); }
    })();
  }, [user, refresh, role]);

  async function signIn(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    try {
      const result = await call("/auth/login", { method: "POST", body: JSON.stringify(login) });
      localStorage.setItem("cd_token", result.token); localStorage.setItem("cd_user", JSON.stringify(result.user)); setUser(result.user); setPage("overview");
    } catch (e) { setNotice(e.message); } finally { setBusy(false); }
  }
  function signOut() { localStorage.removeItem("cd_token"); localStorage.removeItem("cd_user"); setUser(null); setPage("overview"); }
  async function submitAsset(e) {
    e.preventDefault(); try { await call("/assets", { method: "POST", body: JSON.stringify(assetForm) }); setAssetForm({ assetCode:"",name:"",category:"Equipment",location:"",condition:"Good" }); setNotice("Asset saved."); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }
  async function submitRequest(e) {
    e.preventDefault(); try { await call("/requests", { method:"POST", body:JSON.stringify(requestForm) }); setRequestForm({title:"",description:"",category:"Infrastructure",location:""}); setNotice("Request submitted."); setPage("requests"); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }
  async function updateRequest(id, patch) {
    try { await call(`/requests/${id}`, { method:"PATCH", body:JSON.stringify(patch) }); setNotice("Request updated."); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }
  async function support(id) {
    try { await call(`/requests/${id}/support`, { method:"POST" }); setNotice("Your support was recorded."); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }
  async function submitCollege(e) {
    e.preventDefault(); try { await call("/super/colleges", {method:"POST",body:JSON.stringify(collegeForm)}); setCollegeForm({name:"",code:"",city:"Kanpur",state:"Uttar Pradesh"}); setNotice("College added."); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }
  async function submitEvidence(e) {
    e.preventDefault(); try { await call("/evidence", {method:"POST",body:JSON.stringify(evidenceForm)}); setEvidenceForm({criterion:"Infrastructure",title:"",description:"",status:"Available"}); setNotice("Evidence record added."); setRefresh(x=>x+1); } catch(e){setNotice(e.message);}
  }

  if (!user) return <div className="login-wrap"><div className="login-card"><div className="brand-mark"><GraduationCap size={27}/></div><div className="eyebrow">CAMPUS OPERATIONS PLATFORM</div><h1>CampusDrishti <em>AI</em></h1><p className="muted">One clear view of campus resources, student needs and institutional readiness.</p><form onSubmit={signIn} className="form"><label>College email<input type="email" required value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label><label>Password<input type="password" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label><button className="primary wide" disabled={busy}>{busy?"Signing in…":"Sign in"} <ChevronRight size={17}/></button></form>{notice&&<div className="notice error">{notice}</div>}<div className="demo-box"><b>Demo access</b><span>Admin: admin@hbtu.demo</span><span>Student: student@hbtu.demo</span><span>Super-admin: superadmin@campusdrishti.demo</span><small>Demo password: ChangeMe!12345</small></div><small className="muted">HBTU pilot environment · Demo data only</small></div></div>;

  const filteredAssets = assets.filter(a => `${a.name} ${a.assetCode} ${a.location}`.toLowerCase().includes(search.toLowerCase()));
  const filteredRequests = requests.filter(r => `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><GraduationCap size={22}/></div><div><b>CampusDrishti</b><small>AI · CAMPUS PLATFORM</small></div></div><div className="college-chip"><Building2 size={16}/><span>{role==="superadmin"?"Platform workspace":"HBTU · Kanpur"}</span></div><div className="nav-label">WORKSPACE</div><nav>{nav.map(([id,label,Icon])=><button key={id} className={page===id?"nav active":"nav"} onClick={()=>{setPage(id);setNotice("");}}><Icon size={18}/>{label}</button>)}</nav><div className="sidebar-bottom"><div className="user-mini"><div className="avatar">{user.name?.[0]}</div><div><b>{user.name}</b><small>{role}</small></div></div><button className="nav" onClick={signOut}><LogOut size={18}/>Sign out</button></div></aside>
  <main className="main"><header className="topbar"><div><div className="eyebrow">HBTU PILOT · CAMPUS OPERATIONS</div><h2>{nav.find(n=>n[0]===page)?.[1] || "CampusDrishti"}</h2></div><div className="top-actions"><span className="status-pill"><span/> System online</span><div className="avatar">{user.name?.[0]}</div></div></header>
  {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice} <span>×</span></div>}
  {page==="overview"&&<><section className="welcome"><div><div className="eyebrow light">GOOD TO HAVE YOU HERE</div><h1>{role==="superadmin"?"Platform control centre":role==="student"?"Your campus, in view.":"Campus operations at a glance."}</h1><p>{role==="superadmin"?"Monitor colleges and platform activity from one workspace.":role==="student"?"Raise a need, follow its progress and support campus improvements.":"A single workspace for campus assets, student feedback and institutional evidence."}</p></div><div className="welcome-icon"><Activity size={44}/></div></section>
  <div className="stat-grid">{(role==="superadmin"?[["Colleges",stats.colleges,Building2],["Users",stats.users,GraduationCap],["Assets",stats.assets,Archive],["Requests",stats.requests,ClipboardList]]:role==="student"?[["My requests",requests.length,ClipboardList],["Open requests",requests.filter(r=>!["Resolved","Rejected"].includes(r.status)).length,Activity],["Resolved",requests.filter(r=>r.status==="Resolved").length,CheckCircle2]]:[["Campus assets",stats.assets,Archive],["Student requests",stats.requests,ClipboardList],["Open issues",stats.open,Activity],["Resolved",stats.resolved,CheckCircle2],...(role==="admin"?[["Evidence records",stats.evidence,FileText]]:[])]).map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-icon"><Icon size={19}/></div><div className="stat-value">{value??0}</div><div className="stat-label">{label}</div></div>)}</div>
  {role==="superadmin"?<section className="panel"><div className="panel-head"><div><h3>Colleges on CampusDrishti</h3><p>Manage participating institutions.</p></div><button className="secondary" onClick={()=>setPage("colleges")}>Manage colleges <ChevronRight size={16}/></button></div><CollegeTable colleges={colleges}/></section>:<div className="two-col"><section className="panel"><div className="panel-head"><div><h3>Recent campus requests</h3><p>Latest reported needs and their status.</p></div><button className="text-btn" onClick={()=>setPage("requests")}>View all <ChevronRight size={15}/></button></div><RequestList rows={requests.slice(0,4)} role={role}/></section><section className="panel accent-panel"><div className="sparkle"><Sparkles size={20}/></div><h3>AI Priority Engine</h3><p>Surface recurring and potentially urgent campus needs for staff review.</p><div className="mini-metric"><b>{suggestions.length}</b><span>open items evaluated</span></div>{role==="admin"?<button className="primary" onClick={()=>setPage("priority")}>Review suggestions <ChevronRight size={16}/></button>:<small>Priority recommendations are reviewed by administrators.</small>}</section></div>}</>}

  {page==="assets"&&<><div className="page-intro"><div><h3>Campus asset register</h3><p>Keep a reliable record of equipment, spaces and maintenance condition.</p></div><div className="search"><Search size={16}/><input placeholder="Search assets…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="two-col asset-layout"><section className="panel"><h3>Registered assets</h3><AssetTable rows={filteredAssets}/></section>{role==="admin"&&<section className="panel"><h3>Add an asset</h3><form className="form" onSubmit={submitAsset}><label>Asset ID<input required value={assetForm.assetCode} onChange={e=>setAssetForm({...assetForm,assetCode:e.target.value})} placeholder="HBTU-LAB-101"/></label><label>Asset name<input required value={assetForm.name} onChange={e=>setAssetForm({...assetForm,name:e.target.value})}/></label><label>Category<select value={assetForm.category} onChange={e=>setAssetForm({...assetForm,category:e.target.value})}>{["Laboratory","Classroom","Equipment","Library","Other"].map(x=><option>{x}</option>)}</select></label><label>Location<input value={assetForm.location} onChange={e=>setAssetForm({...assetForm,location:e.target.value})}/></label><label>Condition<select value={assetForm.condition} onChange={e=>setAssetForm({...assetForm,condition:e.target.value})}>{["Good","Needs attention","Out of service"].map(x=><option>{x}</option>)}</select></label><button className="primary"><Plus size={16}/> Save asset</button></form></section>}</div></>}

  {page==="requests"&&<><div className="page-intro"><div><h3>{role==="student"?"Your requests":"Student needs and complaints"}</h3><p>Track submissions and keep the response process transparent.</p></div><div className="search"><Search size={16}/><input placeholder="Search requests…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="panel"><RequestList rows={filteredRequests} role={role} onUpdate={updateRequest} onSupport={support}/></div></>}
  {page==="new-request"&&<section className="panel form-panel"><h3>Raise a campus request</h3><p>Describe the issue clearly so the right team can review it.</p><form className="form" onSubmit={submitRequest}><label>Request title<input required value={requestForm.title} onChange={e=>setRequestForm({...requestForm,title:e.target.value})} placeholder="e.g. Drinking water facility needs repair"/></label><label>Category<select value={requestForm.category} onChange={e=>setRequestForm({...requestForm,category:e.target.value})}>{["Infrastructure","Laboratory","Cleanliness","IT","Safety","Other"].map(x=><option>{x}</option>)}</select></label><label>Location<input value={requestForm.location} onChange={e=>setRequestForm({...requestForm,location:e.target.value})}/></label><label>Description<textarea required rows="5" value={requestForm.description} onChange={e=>setRequestForm({...requestForm,description:e.target.value})}/></label><button className="primary">Submit request <ChevronRight size={16}/></button></form></section>}
  {page==="priority"&&<><div className="callout"><Sparkles size={20}/><div><b>Priority suggestions for administrator review</b><p>Current starter uses transparent rules and support counts. It is not yet a trained AI model, and it does not automatically change request priority.</p></div></div><div className="panel"><div className="panel-head"><div><h3>Suggested priorities</h3><p>Open requests ranked for human review.</p></div></div>{suggestions.length?<div className="priority-list">{suggestions.map(s=><div className="priority-row"><div className="priority-dot"/><div className="priority-main"><b>{s.title}</b><small>{s.category} · {s.supportCount} supports</small><p>{s.reason}</p></div><div className="priority-actions"><span className={`priority ${s.suggestedPriority.toLowerCase()}`}>{s.suggestedPriority}</span><select defaultValue={s.suggestedPriority} onChange={e=>updateRequest(s.id,{priority:e.target.value})}>{["Low","Medium","High","Critical"].map(v=><option>{v}</option>)}</select></div></div>)}</div>:<div className="empty">No open requests to evaluate yet.</div>}</div></>}
  {page==="evidence"&&<><div className="page-intro"><div><h3>Accreditation evidence library</h3><p>Organise evidence records for institutional review and reporting.</p></div></div><div className="two-col"><section className="panel"><h3>Evidence records</h3>{evidence.length?evidence.map(e=><div className="evidence-row"><div className="file-icon"><FileText size={18}/></div><div><b>{e.title}</b><small>{e.criterion} · Updated {moneyDate(e.updatedAt)}</small></div><span className={`evidence-status ${e.status.toLowerCase().replace(" ","-")}`}>{e.status}</span></div>):<div className="empty">No evidence records yet.</div>}</section><section className="panel"><h3>Add evidence record</h3><form className="form" onSubmit={submitEvidence}><label>Criterion / category<input required value={evidenceForm.criterion} onChange={e=>setEvidenceForm({...evidenceForm,criterion:e.target.value})}/></label><label>Record title<input required value={evidenceForm.title} onChange={e=>setEvidenceForm({...evidenceForm,title:e.target.value})}/></label><label>Description<textarea rows="3" value={evidenceForm.description} onChange={e=>setEvidenceForm({...evidenceForm,description:e.target.value})}/></label><label>Record status<select value={evidenceForm.status} onChange={e=>setEvidenceForm({...evidenceForm,status:e.target.value})}>{["Available","Needs update","Missing"].map(x=><option>{x}</option>)}</select></label><button className="primary">Add record</button></form><small className="muted">This version stores metadata only; secure document uploads are a later integration.</small></section></div></>}
  {page==="colleges"&&<><div className="page-intro"><div><h3>College management</h3><p>Add institutions and create their first administrator account.</p></div></div><div className="two-col"><section className="panel"><h3>Registered colleges</h3><CollegeTable colleges={colleges}/></section><section className="panel"><h3>Register a college</h3><form className="form" onSubmit={submitCollege}><label>College name<input required value={collegeForm.name} onChange={e=>setCollegeForm({...collegeForm,name:e.target.value})}/></label><label>Unique code<input required value={collegeForm.code} onChange={e=>setCollegeForm({...collegeForm,code:e.target.value.toUpperCase()})} placeholder="HBTU"/></label><label>City<input value={collegeForm.city} onChange={e=>setCollegeForm({...collegeForm,city:e.target.value})}/></label><label>State<input value={collegeForm.state} onChange={e=>setCollegeForm({...collegeForm,state:e.target.value})}/></label><button className="primary">Add college</button></form><p className="muted small">Next step: create the college administrator from the super-admin college detail workflow.</p></section></div></>}
  <footer>CampusDrishti AI <span>·</span> HBTU pilot <span>·</span> Built for transparent campus operations</footer></main></div>;
}

function RequestList({rows,role,onUpdate,onSupport}) {
  if (!rows?.length) return <div className="empty">No requests found.</div>;
  return <div className="request-list">{rows.map(r=><div className="request-row" key={r._id}><div className="request-symbol"><ClipboardList size={18}/></div><div className="request-main"><b>{r.title}</b><p>{r.description}</p><small>{r.category} · {r.location||"Location not specified"} · {r.submittedBy?.name||"You"} · {moneyDate(r.createdAt)}</small><div className="request-foot"><span className={`status ${r.status.toLowerCase().replaceAll(" ","-")}`}>{r.status}</span><span className="priority-label">{r.priority} priority</span><span className="support-count">♥ {r.supportCount||0}</span></div></div>{role==="admin"||role==="maintenance"?<div className="request-controls"><select value={r.status} onChange={e=>onUpdate(r._id,{status:e.target.value})}>{["Submitted","Under review","In progress","Resolved","Rejected"].map(v=><option>{v}</option>)}</select><select value={r.priority} onChange={e=>onUpdate(r._id,{priority:e.target.value})}>{["Low","Medium","High","Critical"].map(v=><option>{v}</option>)}</select></div>:role==="student"&&<button className="secondary support" onClick={()=>onSupport(r._id)}>Support</button>}</div>)}</div>;
}
function AssetTable({rows}) { return <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Category</th><th>Location</th><th>Condition</th></tr></thead><tbody>{rows?.map(a=><tr key={a._id}><td><b>{a.name}</b><small>{a.assetCode}</small></td><td>{a.category}</td><td>{a.location||"—"}</td><td><span className={`condition ${a.condition.toLowerCase().replaceAll(" ","-")}`}>{a.condition}</span></td></tr>)}</tbody></table>{!rows?.length&&<div className="empty">No assets found.</div>}</div>; }
function CollegeTable({colleges}) { return <div className="table-wrap"><table><thead><tr><th>Institution</th><th>Code</th><th>Location</th><th>Status</th></tr></thead><tbody>{colleges?.map(c=><tr key={c._id}><td><b>{c.name}</b></td><td>{c.code}</td><td>{c.city}, {c.state}</td><td><span className={`status ${c.active?"resolved":"rejected"}`}>{c.active?"Active":"Inactive"}</span></td></tr>)}</tbody></table>{!colleges?.length&&<div className="empty">No colleges registered.</div>}</div>; }

createRoot(document.getElementById("root")).render(<App/>);
