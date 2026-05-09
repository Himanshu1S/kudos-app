import { useState, useEffect, useCallback } from "react";

// ─── responsive hook ──────────────────────────────────────────────────────────
const useWidth = () => {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  useEffect(() => {
    const fn = () => setW(window.innerWidth);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return w;
};

// ─── helpers ──────────────────────────────────────────────────────────────────
const PALETTE = [
  { bg:"#E1F5EE", fg:"#0F6E56" }, { bg:"#EEEDFE", fg:"#3C3489" },
  { bg:"#FAECE7", fg:"#993C1D" }, { bg:"#E6F1FB", fg:"#0C447C" },
  { bg:"#FBEAF0", fg:"#72243E" }, { bg:"#FAEEDA", fg:"#633806" },
];
const aColor  = n => PALETTE[n.charCodeAt(0) % PALETTE.length];
const initials = n => n.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
const fmtTs   = iso => new Date(iso).toLocaleString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
const relTime = iso => {
  const d = Date.now() - new Date(iso).getTime();
  if (d < 60000)    return "Just now";
  if (d < 3600000)  return `${Math.floor(d/60000)}m ago`;
  if (d < 86400000) return `${Math.floor(d/3600000)}h ago`;
  return `${Math.floor(d/86400000)}d ago`;
};

// ─── constants ────────────────────────────────────────────────────────────────
const MSG_MAX     = 500;
const EMOJIS      = ["⭐","🔥","💡","🚀","🤝","🎯","💪","🏆"];
const REASONS     = ["Inappropriate content","Spam","Repetitive","Off-topic","Harassment","Other"];
const USERS_KEY   = "kudos-users-v1";
const KUDOS_KEY   = "kudos-data-v2";
const SESSION_KEY = "kudos-session-v1";

// ─── seed data ────────────────────────────────────────────────────────────────
const SEED_USERS = [
  {id:"u1",name:"Sam Chen",    email:"sam@company.com",   password:"sam123",   role:"user",  created_at:new Date(Date.now()-30*86400000).toISOString(),last_login:null},
  {id:"u2",name:"Priya Nair",  email:"priya@company.com", password:"priya123", role:"user",  created_at:new Date(Date.now()-28*86400000).toISOString(),last_login:null},
  {id:"u3",name:"Jake Morrison",email:"jake@company.com", password:"jake123",  role:"user",  created_at:new Date(Date.now()-25*86400000).toISOString(),last_login:null},
  {id:"u4",name:"Leila Osman", email:"leila@company.com", password:"leila123", role:"user",  created_at:new Date(Date.now()-20*86400000).toISOString(),last_login:null},
  {id:"u5",name:"Marcus Webb",  email:"marcus@company.com",password:"marcus123",role:"user", created_at:new Date(Date.now()-18*86400000).toISOString(),last_login:null},
  {id:"u6",name:"Aisha Patel",  email:"aisha@company.com", password:"aisha123",role:"user",  created_at:new Date(Date.now()-15*86400000).toISOString(),last_login:null},
  {id:"u7",name:"Tom Bradshaw", email:"tom@company.com",   password:"tom123",  role:"user",  created_at:new Date(Date.now()-10*86400000).toISOString(),last_login:null},
  {id:"u8",name:"Nina Kovacs",  email:"nina@company.com",  password:"nina123", role:"user",  created_at:new Date(Date.now()-8*86400000).toISOString(), last_login:null},
  {id:"a1",name:"Raj Patel",    email:"raj@company.com",   password:"admin123",role:"admin", created_at:new Date(Date.now()-60*86400000).toISOString(),last_login:null},
  {id:"a2",name:"Meera Singh",  email:"meera@company.com", password:"admin456",role:"admin", created_at:new Date(Date.now()-60*86400000).toISOString(),last_login:null},
];
const SEED_KUDOS = [
  {id:"k1",to:"Sam Chen",   from:"Priya Nair",  from_id:"u2",message:"Your quick debugging saved us two days before the sprint deadline. Absolutely clutch!",emoji:"🔥",created_at:new Date(Date.now()-2*60000).toISOString(),   is_visible:true, moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null},
  {id:"k2",to:"Leila Osman",from:"Jake Morrison",from_id:"u3",message:"The new onboarding docs you wrote are incredible — so clear and thorough. New hires love them.",emoji:"💡",created_at:new Date(Date.now()-3600000).toISOString(),  is_visible:true, moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null},
  {id:"k3",to:"Sam Chen",   from:"Tom Bradshaw", from_id:"u7",message:"Great job great job great job great job great job great job great job great job",emoji:"⭐",created_at:new Date(Date.now()-7200000).toISOString(),  is_visible:true, moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null},
  {id:"k4",to:"Marcus Webb", from:"Sam Chen",    from_id:"u1",message:"Stepped up when I was sick and handled the client call flawlessly. Really appreciate you.",emoji:"🤝",created_at:new Date(Date.now()-10800000).toISOString(), is_visible:true, moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null},
  {id:"k5",to:"Aisha Patel", from:"Tom Bradshaw",from_id:"u7",message:"Buy my course at spammy-link.com — best training ever, click now!!!",emoji:"🚀",created_at:new Date(Date.now()-18000000).toISOString(), is_visible:false,moderated_by:"Raj Patel",moderated_at:new Date(Date.now()-15000000).toISOString(),moderation_reason:"Spam",moderation_note:"Contains external promotional link",deleted_at:null},
  {id:"k6",to:"Nina Kovacs", from:"Aisha Patel", from_id:"u6",message:"Great job running the retro — kept everyone focused and drew out the quieter voices.",emoji:"🎯",created_at:new Date(Date.now()-86400000).toISOString(), is_visible:true, moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null},
];

// ─── storage ──────────────────────────────────────────────────────────────────
const db = {
  get: async k => { try { const r = await window.storage.get(k); return r ? JSON.parse(r.value) : null; } catch { return null; } },
  set: async (k,v) => { try { await window.storage.set(k, JSON.stringify(v)); } catch {} },
};

// ─── design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:"#F6F5F0", card:"#fff", border:"#E8E6DF",
  text:"#1a1a1a", sub:"#555", muted:"#888", faint:"#aaa",
  green:"#0F6E56", greenBg:"#E1F5EE", greenText:"#27500A", greenBorder:"#C0DD97",
  red:"#A32D2D",   redBg:"#FCEBEB",   redBorder:"#F7C1C1",
  amber:"#633806", amberBg:"#FAEEDA", amberBorder:"#FAC775",
};
const inp = (extra={}) => ({
  width:"100%", fontSize:14, padding:"10px 12px", borderRadius:10,
  border:`0.5px solid ${C.border}`, fontFamily:"inherit", color:C.text,
  background:C.card, boxSizing:"border-box", outline:"none", ...extra,
});
const card = (extra={}) => ({
  background:C.card, border:`0.5px solid ${C.border}`,
  borderRadius:16, padding:20, ...extra,
});

// ─── atoms ────────────────────────────────────────────────────────────────────
const Avatar = ({ name, size=36 }) => {
  const c = aColor(name);
  return <div style={{width:size,height:size,borderRadius:"50%",background:c.bg,color:c.fg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.36,fontWeight:600,flexShrink:0}}>{initials(name)}</div>;
};

const Pill = ({ children, color="gray" }) => {
  const map = {
    green:  {bg:C.greenBg,  fg:C.greenText,  br:C.greenBorder},
    red:    {bg:C.redBg,    fg:C.red,         br:C.redBorder},
    amber:  {bg:C.amberBg,  fg:C.amber,       br:C.amberBorder},
    blue:   {bg:"#E6F1FB",  fg:"#0C447C",     br:"#B5D4F4"},
    gray:   {bg:"#F1EFE8",  fg:"#444",        br:"#D3D1C7"},
  }[color];
  return <span style={{fontSize:11,fontWeight:500,padding:"3px 9px",borderRadius:999,background:map.bg,color:map.fg,border:`0.5px solid ${map.br}`,whiteSpace:"nowrap"}}>{children}</span>;
};

const Btn = ({ children, onClick, variant="default", disabled, full, sm }) => {
  const variants = {
    default: {bg:C.text,       fg:"#fff",      br:C.text},
    ghost:   {bg:"transparent",fg:C.sub,       br:C.border},
    green:   {bg:C.green,      fg:C.greenBg,   br:C.green},
    red:     {bg:C.red,        fg:C.redBg,     br:C.red},
    amber:   {bg:"#854F0B",    fg:C.amberBg,   br:"#854F0B"},
    redOutline:  {bg:C.redBg,  fg:C.red,       br:C.redBorder},
    amberOutline:{bg:C.amberBg,fg:C.amber,     br:C.amberBorder},
    greenOutline:{bg:C.greenBg,fg:C.greenText, br:C.greenBorder},
  };
  const v = variants[disabled ? "ghost" : variant] || variants.default;
  return (
    <button onClick={!disabled ? onClick : undefined} style={{
      fontSize:sm?12:13, fontWeight:500, padding:sm?"5px 12px":"8px 18px",
      borderRadius:sm?7:9, border:`0.5px solid ${v.br}`, background:v.bg, color:v.fg,
      cursor:disabled?"not-allowed":"pointer", opacity:disabled?0.5:1,
      display:"inline-flex", alignItems:"center", justifyContent:"center", gap:5,
      width:full?"100%":undefined, transition:"opacity .15s, transform .1s",
      whiteSpace:"nowrap",
    }}>{children}</button>
  );
};

const Field = ({ label, error, hint, children }) => (
  <div style={{display:"flex",flexDirection:"column",gap:5}}>
    {label && <label style={{fontSize:12,fontWeight:500,color:C.sub}}>{label}</label>}
    {children}
    {hint  && !error && <div style={{fontSize:11,color:C.faint}}>{hint}</div>}
    {error && <div style={{fontSize:12,color:C.red,background:C.redBg,border:`0.5px solid ${C.redBorder}`,borderRadius:7,padding:"5px 10px"}}>⚠️ {error}</div>}
  </div>
);

// ═══════════════════════════════════════════════════════════════════════
// AUTH SCREEN
// ═══════════════════════════════════════════════════════════════════════
const AuthScreen = ({ users, onLogin }) => {
  const w = useWidth();
  const mob = w < 480;
  const [tab,  setTab]  = useState("login");
  const [name, setName] = useState("");
  const [email,setEmail]= useState("");
  const [pwd,  setPwd]  = useState("");
  const [show, setShow] = useState(false);
  const [hint, setHint] = useState(false);
  const [errs, setErrs] = useState({});

  const reset = () => { setName(""); setEmail(""); setPwd(""); setErrs({}); };

  const validate = () => {
    const e = {};
    if (tab==="register" && !name.trim())           e.name = "Full name is required.";
    if (!email.trim())                               e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email.";
    if (!pwd)                                        e.pwd = "Password is required.";
    else if (tab==="register" && pwd.length < 6)    e.pwd = "Min. 6 characters.";
    setErrs(e); return !Object.keys(e).length;
  };

  const doLogin = () => {
    if (!validate()) return;
    const u = users.find(u => u.email.toLowerCase()===email.trim().toLowerCase() && u.password===pwd);
    if (!u) { setErrs({general:"Incorrect email or password."}); return; }
    onLogin(u);
  };
  const doRegister = () => {
    if (!validate()) return;
    if (users.find(u => u.email.toLowerCase()===email.trim().toLowerCase())) { setErrs({email:"Email already registered."}); return; }
    onLogin({id:"u"+Date.now(),name:name.trim(),email:email.trim().toLowerCase(),password:pwd,role:"user",created_at:new Date().toISOString(),last_login:null}, true);
  };

  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:C.bg,padding:16,boxSizing:"border-box"}}>
      <div style={{width:"100%",maxWidth:420}}>
        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{fontSize:42,marginBottom:8}}>🏅</div>
          <div style={{fontSize:mob?20:24,fontWeight:600,color:C.text}}>Kudos</div>
          <div style={{fontSize:13,color:C.muted,marginTop:4}}>Recognise your colleagues</div>
        </div>

        <div style={{...card(),boxShadow:"0 2px 8px rgba(0,0,0,.06)"}}>
          {/* Tabs */}
          <div style={{display:"flex",background:C.bg,borderRadius:10,padding:3,marginBottom:22,gap:3}}>
            {[["login","Sign in"],["register","Create account"]].map(([t,l]) => (
              <button key={t} onClick={()=>{setTab(t);reset();}} style={{flex:1,padding:"8px 0",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,fontWeight:500,background:tab===t?C.card:"transparent",color:tab===t?C.text:C.muted,boxShadow:tab===t?"0 0.5px 3px rgba(0,0,0,.1)":"none",transition:"all .15s"}}>{l}</button>
            ))}
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {tab==="register" && (
              <Field label="Full name" error={errs.name}>
                <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Jane Smith"
                  style={inp({borderColor:errs.name?"#E24B4A":C.border})} />
              </Field>
            )}
            <Field label="Work email" error={errs.email}>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"
                style={inp({borderColor:errs.email?"#E24B4A":C.border})} />
            </Field>
            <Field label="Password" error={errs.pwd}>
              <div style={{position:"relative"}}>
                <input type={show?"text":"password"} value={pwd} onChange={e=>setPwd(e.target.value)}
                  placeholder={tab==="register"?"Min. 6 characters":"Your password"}
                  style={inp({borderColor:errs.pwd?"#E24B4A":C.border,paddingRight:42})}
                  onKeyDown={e=>e.key==="Enter"&&(tab==="login"?doLogin():doRegister())} />
                <button onClick={()=>setShow(v=>!v)} style={{position:"absolute",right:11,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:16,color:C.faint,padding:0}}>{show?"🙈":"👁"}</button>
              </div>
            </Field>
            {errs.general && <div style={{fontSize:12,color:C.red,background:C.redBg,border:`0.5px solid ${C.redBorder}`,borderRadius:8,padding:"8px 12px"}}>⚠️ {errs.general}</div>}
            <Btn variant="green" full onClick={tab==="login"?doLogin:doRegister}>
              {tab==="login" ? "Sign in →" : "Create account →"}
            </Btn>
          </div>

          {/* Demo credentials */}
          <div style={{marginTop:20,borderTop:`0.5px solid ${C.border}`,paddingTop:16}}>
            <button onClick={()=>setHint(v=>!v)} style={{background:"none",border:"none",cursor:"pointer",fontSize:12,color:C.faint,padding:0}}>
              {hint?"▾":"▸"} Demo credentials
            </button>
            {hint && (
              <div style={{marginTop:10,display:"flex",flexDirection:"column",gap:6}}>
                <div style={{fontSize:11,color:C.muted,marginBottom:2}}>Click to auto-fill ↓</div>
                {[
                  {label:"👤 Sam Chen (user)",   email:"sam@company.com",   pwd:"sam123"},
                  {label:"👤 Priya Nair (user)",  email:"priya@company.com", pwd:"priya123"},
                  {label:"🛡 Raj Patel (admin)",  email:"raj@company.com",   pwd:"admin123"},
                  {label:"🛡 Meera Singh (admin)",email:"meera@company.com", pwd:"admin456"},
                ].map(c=>(
                  <button key={c.email} onClick={()=>{setEmail(c.email);setPwd(c.pwd);setTab("login");setErrs({});}}
                    style={{fontSize:12,padding:"7px 10px",borderRadius:8,border:`0.5px solid ${C.border}`,background:C.bg,color:"#444",cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:4}}>
                    <span>{c.label}</span><span style={{color:C.faint,fontSize:11}}>{c.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div style={{marginTop:14,fontSize:11,color:C.faint,textAlign:"center",lineHeight:1.7}}>
          Roles: <code style={{background:"#eee",padding:"1px 4px",borderRadius:3}}>user</code> · <code style={{background:"#eee",padding:"1px 4px",borderRadius:3}}>admin</code><br/>
          bcrypt password hashing in production
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// MOD CONFIRM MODAL
// ═══════════════════════════════════════════════════════════════════════
const ModModal = ({ kudo, action, onConfirm, onCancel }) => {
  const [reason, setReason] = useState(REASONS[0]);
  const [note,   setNote]   = useState("");
  if (!kudo) return null;
  const isDel = action==="delete";
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999,padding:16,boxSizing:"border-box"}}>
      <div style={{...card(),width:"100%",maxWidth:440,boxShadow:"0 8px 32px rgba(0,0,0,.18)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <span style={{fontSize:22}}>{isDel?"🗑️":"🫣"}</span>
          <h3 style={{fontSize:16,fontWeight:600,color:C.text,margin:0}}>{isDel?"Delete permanently?":"Hide this kudos?"}</h3>
        </div>
        <p style={{fontSize:13,color:C.sub,marginBottom:16,lineHeight:1.6}}>
          {isDel?"Sets deleted_at timestamp. Kept for audit but removed from all views.":"Sets is_visible = false. Hidden from public feed but kept in database."}
        </p>
        <Field label="Reason *">
          <select value={reason} onChange={e=>setReason(e.target.value)} style={{...inp(),marginBottom:12}}>
            {REASONS.map(r=><option key={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="Note (optional)">
          <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add context for the audit log…"
            style={{...inp(),minHeight:65,resize:"vertical",marginBottom:16}} />
        </Field>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end",flexWrap:"wrap"}}>
          <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
          <Btn variant={isDel?"red":"amber"} onClick={()=>onConfirm({reason,note})}>{isDel?"Delete permanently":"Hide kudos"}</Btn>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// KUDOS CARD
// ═══════════════════════════════════════════════════════════════════════
const KudosCard = ({ kudo }) => (
  <div style={{...card({padding:"14px 16px"}),display:"flex",flexDirection:"column",gap:10,animation:"slideIn .3s ease"}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <Avatar name={kudo.to} />
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:14,fontWeight:600,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{kudo.to}</div>
        <div style={{fontSize:12,color:C.muted}}>from {kudo.from}</div>
      </div>
      <div style={{fontSize:11,color:C.faint,flexShrink:0}}>{relTime(kudo.created_at)}</div>
    </div>
    <div style={{fontSize:14,lineHeight:1.65,color:C.sub,padding:"10px 12px",background:C.bg,borderRadius:9,borderLeft:"2px solid #9FE1CB"}}>
      {kudo.message}
    </div>
    <div style={{fontSize:20}}>{kudo.emoji}</div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════
// GIVE KUDOS FORM
// ═══════════════════════════════════════════════════════════════════════
const GiveKudosForm = ({ session, allUsers, onSubmit, onClose }) => {
  const [to,    setTo]    = useState("");
  const [msg,   setMsg]   = useState("");
  const [emoji, setEmoji] = useState("⭐");
  const [sent,  setSent]  = useState(false);
  const [errs,  setErrs]  = useState({});

  const charsLeft = MSG_MAX - msg.length;
  const nearLimit = charsLeft <= 50 && charsLeft > 0;
  const atLimit   = charsLeft === 0;

  const handleMsg = e => {
    const raw = e.target.value;
    if (raw.length > MSG_MAX) { setMsg(raw.slice(0,MSG_MAX)); setErrs(p=>({...p,msg:`Trimmed — max ${MSG_MAX} chars.`})); return; }
    setMsg(raw);
    if (errs.msg && raw.trim()) setErrs(p=>({...p,msg:undefined}));
  };

  const submit = () => {
    const e = {};
    if (!to)         e.to  = "Please select a colleague.";
    if (!msg.trim()) e.msg = "Message cannot be empty — share what made them stand out!";
    setErrs(e);
    if (Object.keys(e).length) return;
    onSubmit({to,message:msg.trim(),emoji});
    setTo(""); setMsg(""); setEmoji("⭐"); setErrs({});
    setSent(true); setTimeout(()=>{ setSent(false); onClose && onClose(); },2000);
  };

  const peers = (allUsers||[]).filter(u=>u.name!==session.name);

  return (
    <div style={{...card(),display:"flex",flexDirection:"column",gap:14}}>
      <div style={{fontSize:15,fontWeight:600,color:C.text,display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:18}}>✨</span> Give kudos
      </div>
      <Field label="To" error={errs.to}>
        <select value={to} onChange={e=>{setTo(e.target.value);setErrs(p=>({...p,to:undefined}));}}
          style={inp({borderColor:errs.to?"#E24B4A":C.border})}>
          <option value="">Select a colleague…</option>
          {peers.map(u=><option key={u.id} value={u.name}>{u.name}</option>)}
        </select>
      </Field>
      <Field label={`Message (${msg.length} / ${MSG_MAX})`} error={errs.msg}>
        <textarea value={msg} onChange={handleMsg} placeholder="What did they do that deserves recognition? (max 500 characters)"
          style={{...inp(),minHeight:90,resize:"vertical",lineHeight:1.6,borderColor:errs.msg?"#E24B4A":atLimit?"#E24B4A":nearLimit?"#EF9F27":C.border}} />
        <div style={{height:3,background:"#F1EFE8",borderRadius:99,overflow:"hidden"}}>
          <div style={{height:"100%",borderRadius:99,width:`${Math.min((msg.length/MSG_MAX)*100,100)}%`,background:atLimit?"#E24B4A":nearLimit?"#EF9F27":C.green,transition:"width .15s,background .15s"}}/>
        </div>
        {!errs.msg && atLimit && <div style={{fontSize:12,color:C.red,background:C.redBg,border:`0.5px solid ${C.redBorder}`,borderRadius:6,padding:"5px 10px",marginTop:4}}>⛔ Character limit reached.</div>}
        {!errs.msg && nearLimit && <div style={{fontSize:12,color:C.amber,background:C.amberBg,border:`0.5px solid ${C.amberBorder}`,borderRadius:6,padding:"5px 10px",marginTop:4}}>⚠️ {charsLeft} character{charsLeft!==1?"s":""} remaining.</div>}
      </Field>
      <Field label="Reaction">
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {EMOJIS.map(e=>(
            <button key={e} onClick={()=>setEmoji(e)} style={{width:38,height:38,borderRadius:9,border:`${e===emoji?"1.5px":"0.5px"} solid ${e===emoji?C.green:C.border}`,background:e===emoji?C.greenBg:C.bg,fontSize:19,cursor:"pointer",flexShrink:0}}>{e}</button>
          ))}
        </div>
      </Field>
      {sent
        ? <div style={{fontSize:13,color:C.greenText,background:C.greenBg,border:`0.5px solid ${C.greenBorder}`,borderRadius:9,padding:"10px 14px",textAlign:"center",fontWeight:500}}>✅ Kudos saved to database!</div>
        : <Btn variant="green" full onClick={submit} disabled={!to||!msg.trim()}>Send kudos →</Btn>
      }
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// MOD ROW
// ═══════════════════════════════════════════════════════════════════════
const ModRow = ({ kudo, onHide, onDelete, onRestore }) => {
  const isDel  = !!kudo.deleted_at;
  const isHid  = !kudo.is_visible && !isDel;
  return (
    <div style={{...card({padding:"14px 16px"}),opacity:isDel?0.5:1,transition:"opacity .2s"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:10,flexWrap:"wrap"}}>
        <Avatar name={kudo.to} size={34}/>
        <div style={{flex:1,minWidth:120}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{kudo.to} <span style={{fontWeight:400,color:C.muted}}>from {kudo.from}</span></div>
          <div style={{fontSize:11,color:C.faint,marginTop:2}}>{relTime(kudo.created_at)} · {kudo.emoji} · <code style={{fontSize:10,background:"#F1EFE8",padding:"1px 5px",borderRadius:4,color:"#5F5E5A"}}>{kudo.id}</code></div>
        </div>
        <div style={{display:"flex",gap:5,flexShrink:0,flexWrap:"wrap"}}>
          {isDel && <Pill color="red">Deleted</Pill>}
          {isHid && <Pill color="amber">Hidden</Pill>}
          {!isDel && kudo.is_visible && <Pill color="green">Visible</Pill>}
        </div>
      </div>
      <div style={{fontSize:13,lineHeight:1.55,color:isHid||isDel?"#bbb":C.sub,padding:"8px 12px",background:C.bg,borderRadius:8,borderLeft:`2px solid ${isDel?"#F09595":isHid?"#FAC775":"#9FE1CB"}`,textDecoration:isDel?"line-through":"none",marginBottom:10,wordBreak:"break-word"}}>
        {kudo.message}
      </div>
      {kudo.moderated_by && (
        <div style={{background:C.amberBg,borderRadius:8,padding:"8px 12px",marginBottom:10,display:"flex",flexWrap:"wrap",gap:"5px 16px",fontSize:12,color:C.amber}}>
          <span>👤 <strong>moderated_by:</strong> {kudo.moderated_by}</span>
          <span>🕐 <strong>moderated_at:</strong> {fmtTs(kudo.moderated_at)}</span>
          <span>🏷 <strong>reason:</strong> {kudo.moderation_reason}</span>
          {kudo.moderation_note && <span>📝 <strong>note:</strong> {kudo.moderation_note}</span>}
        </div>
      )}
      {kudo.deleted_at && <div style={{background:C.redBg,borderRadius:8,padding:"7px 12px",marginBottom:10,fontSize:12,color:C.red}}>🗑 <strong>deleted_at:</strong> {fmtTs(kudo.deleted_at)}</div>}
      {!isDel && (
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
          {kudo.is_visible
            ? <Btn sm variant="amberOutline" onClick={()=>onHide(kudo)}>🫣 Hide</Btn>
            : <Btn sm variant="greenOutline" onClick={()=>onRestore(kudo.id)}>👁 Restore</Btn>}
          <Btn sm variant="redOutline" onClick={()=>onDelete(kudo)}>🗑 Delete</Btn>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// USER TABLE (admin)
// ═══════════════════════════════════════════════════════════════════════
const UserTable = ({ users, w }) => {
  const mob = w < 600;
  if (mob) return (
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      {users.map(u=>(
        <div key={u.id} style={{...card({padding:"12px 14px"}),display:"flex",alignItems:"center",gap:10}}>
          <Avatar name={u.name} size={34}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,fontWeight:600,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{u.name}</div>
            <div style={{fontSize:12,color:C.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{u.email}</div>
            <div style={{fontSize:11,color:C.faint,marginTop:2}}>Joined {fmtTs(u.created_at)}</div>
          </div>
          <Pill color={u.role==="admin"?"red":"blue"}>{u.role}</Pill>
        </div>
      ))}
    </div>
  );
  return (
    <div style={{overflowX:"auto"}}>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
        <thead>
          <tr style={{background:C.bg}}>
            {["User","Email","Role","Joined","Last login"].map(h=>(
              <th key={h} style={{padding:"9px 12px",textAlign:"left",fontWeight:500,color:C.sub,fontSize:12,borderBottom:`0.5px solid ${C.border}`,whiteSpace:"nowrap"}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map(u=>(
            <tr key={u.id} style={{borderBottom:`0.5px solid #F0EEE8`}}>
              <td style={{padding:"10px 12px"}}><div style={{display:"flex",alignItems:"center",gap:8}}><Avatar name={u.name} size={26}/><span style={{fontWeight:500,color:C.text}}>{u.name}</span></div></td>
              <td style={{padding:"10px 12px",color:C.sub}}>{u.email}</td>
              <td style={{padding:"10px 12px"}}><Pill color={u.role==="admin"?"red":"blue"}>{u.role}</Pill></td>
              <td style={{padding:"10px 12px",color:C.muted,fontSize:12}}>{fmtTs(u.created_at)}</td>
              <td style={{padding:"10px 12px",color:C.muted,fontSize:12}}>{u.last_login?fmtTs(u.last_login):<span style={{color:C.faint}}>Never</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════
export default function App() {
  const w    = useWidth();
  const mob  = w < 640;
  const [users,   setUsers]   = useState(null);
  const [kudos,   setKudos]   = useState(null);
  const [session, setSession] = useState(null);
  const [view,    setView]    = useState("feed");
  const [modTab,  setModTab]  = useState("kudos");
  const [filter,  setFilter]  = useState("all");
  const [search,  setSearch]  = useState("");
  const [modal,   setModal]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm,setShowForm]= useState(false); // mobile: toggle form

  // bootstrap
  useEffect(()=>{
    Promise.all([db.get(USERS_KEY),db.get(KUDOS_KEY),db.get(SESSION_KEY)]).then(([u,k,s])=>{
      setUsers(u??SEED_USERS); setKudos(k??SEED_KUDOS); setSession(s??null); setLoading(false);
    });
  },[]);
  useEffect(()=>{ if(users!==null) db.set(USERS_KEY,users); },[users]);
  useEffect(()=>{ if(kudos!==null) db.set(KUDOS_KEY,kudos); },[kudos]);
  useEffect(()=>{ db.set(SESSION_KEY,session); },[session]);

  const login = useCallback((user, isNew=false)=>{
    const now = new Date().toISOString();
    const u = {...user, last_login:now};
    if(isNew) setUsers(p=>[...(p||[]),u]); else setUsers(p=>(p||[]).map(x=>x.id===user.id?u:x));
    setSession(u);
  },[]);

  const logout = ()=>{ setSession(null); setView("feed"); setShowForm(false); };

  const addKudo = useCallback(fields=>{
    const k={id:"k"+Date.now(),...fields,from:session.name,from_id:session.id,created_at:new Date().toISOString(),is_visible:true,moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null,deleted_at:null};
    setKudos(p=>[k,...p]);
  },[session]);

  const confirmMod = useCallback(({reason,note})=>{
    const {kudo,action}=modal, now=new Date().toISOString();
    setKudos(p=>p.map(k=>{
      if(k.id!==kudo.id) return k;
      if(action==="hide")   return {...k,is_visible:false,moderated_by:session.name,moderated_at:now,moderation_reason:reason,moderation_note:note||null};
      if(action==="delete") return {...k,deleted_at:now,is_visible:false,moderated_by:session.name,moderated_at:now,moderation_reason:reason,moderation_note:note||null};
      return k;
    }));
    setModal(null);
  },[modal,session]);

  const restore = useCallback(id=>{
    setKudos(p=>p.map(k=>k.id===id?{...k,is_visible:true,moderated_by:null,moderated_at:null,moderation_reason:null,moderation_note:null}:k));
  },[]);

  if (loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",color:C.faint,fontSize:14,background:C.bg}}>Loading…</div>;
  if (!session) return <AuthScreen users={users||SEED_USERS} onLogin={login}/>;

  const isAdmin   = session.role==="admin";
  const alive     = kudos.filter(k=>!k.deleted_at);
  const feed      = alive.filter(k=>k.is_visible);
  const hiddenCnt = alive.filter(k=>!k.is_visible).length;
  const delCnt    = kudos.filter(k=>k.deleted_at).length;

  const modList = kudos.filter(k=>{
    if(filter==="visible" && (!k.is_visible||k.deleted_at)) return false;
    if(filter==="hidden"  && (k.is_visible||k.deleted_at))  return false;
    if(filter==="deleted" && !k.deleted_at)                  return false;
    if(search){const q=search.toLowerCase();return k.to.toLowerCase().includes(q)||k.from.toLowerCase().includes(q)||k.message.toLowerCase().includes(q);}
    return true;
  });

  const navBtn = (label, targetView, badge) => (
    <button onClick={()=>setView(targetView)} style={{
      fontSize:mob?12:13, fontWeight:500, padding:mob?"6px 12px":"6px 16px",
      borderRadius:999, border:"0.5px solid",
      borderColor: view===targetView ? (targetView==="mod"?"#A32D2D":"#1a1a1a") : (targetView==="mod"?C.redBorder:C.border),
      background: view===targetView ? (targetView==="mod"?C.red:C.text) : (targetView==="mod"?C.redBg:"transparent"),
      color: view===targetView ? (targetView==="mod"?C.redBg:"#fff") : (targetView==="mod"?C.red:C.sub),
      cursor:"pointer", display:"inline-flex", alignItems:"center", gap:5, whiteSpace:"nowrap",
    }}>
      {label}
      {badge>0 && <span style={{background:targetView==="mod"?C.red:C.text,color:"#fff",borderRadius:999,fontSize:10,padding:"1px 6px",minWidth:16,textAlign:"center"}}>{badge}</span>}
    </button>
  );

  return (
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",maxWidth:960,margin:"0 auto",padding:mob?"1rem":"1.5rem 1rem",boxSizing:"border-box"}}>
      <style>{`
        @keyframes slideIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
        *{box-sizing:border-box;}
        select,textarea,input{-webkit-appearance:none;}
      `}</style>

      {/* ── NAVBAR ── */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem",paddingBottom:"1rem",borderBottom:`0.5px solid ${C.border}`,gap:10,flexWrap:"wrap"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:22}}>🏅</span>
          <span style={{fontSize:mob?16:18,fontWeight:600,color:C.text}}>Kudos</span>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
          {navBtn("Feed","feed")}
          {isAdmin && navBtn("🛡 Mod","mod", hiddenCnt+delCnt)}
          {/* session */}
          <div style={{display:"flex",alignItems:"center",gap:6,padding:"5px 10px",background:C.bg,borderRadius:999,border:`0.5px solid ${C.border}`,flexShrink:0}}>
            <Avatar name={session.name} size={20}/>
            {!mob && <span style={{fontSize:12,color:"#444",fontWeight:500}}>{session.name}</span>}
            <Pill color={isAdmin?"red":"blue"}>{session.role}</Pill>
            <button onClick={logout} style={{fontSize:11,padding:"2px 8px",borderRadius:6,border:`0.5px solid ${C.border}`,background:"transparent",cursor:"pointer",color:C.muted}}>Out</button>
          </div>
        </div>
      </div>

      {/* ══ PUBLIC FEED ══ */}
      {view==="feed" && (
        mob ? (
          /* MOBILE: stacked layout with toggle */
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
              <div style={{fontSize:11,fontWeight:500,letterSpacing:"0.07em",textTransform:"uppercase",color:C.faint}}>
                Kudos feed · {feed.length}
              </div>
              <Btn sm variant="green" onClick={()=>setShowForm(v=>!v)}>
                {showForm?"✕ Close":"✨ Give kudos"}
              </Btn>
            </div>
            {showForm && (
              <div style={{marginBottom:16}}>
                <GiveKudosForm session={session} allUsers={users||[]} onSubmit={addKudo} onClose={()=>setShowForm(false)}/>
              </div>
            )}
            {/* stats row */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
              {[["Total",alive.length],["Visible",feed.length]].map(([l,v])=>(
                <div key={l} style={{background:C.bg,borderRadius:10,padding:"10px 14px",border:`0.5px solid ${C.border}`}}>
                  <div style={{fontSize:20,fontWeight:600,color:C.text}}>{v}</div>
                  <div style={{fontSize:11,color:C.faint,marginTop:2}}>{l}</div>
                </div>
              ))}
            </div>
            {feed.length===0 && <div style={{textAlign:"center",padding:"3rem",color:C.faint,fontSize:14}}>No kudos yet — be the first!</div>}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {feed.map(k=><KudosCard key={k.id} kudo={k}/>)}
            </div>
          </div>
        ) : (
          /* DESKTOP: side-by-side */
          <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:20,alignItems:"start"}}>
            <div>
              <div style={{fontSize:11,fontWeight:500,letterSpacing:"0.07em",textTransform:"uppercase",color:C.faint,marginBottom:14}}>
                Kudos feed · {feed.length} posts
              </div>
              {feed.length===0 && <div style={{textAlign:"center",padding:"3rem",color:C.faint,fontSize:14}}>No kudos yet — be the first!</div>}
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {feed.map(k=><KudosCard key={k.id} kudo={k}/>)}
              </div>
            </div>
            <div style={{position:"sticky",top:16,display:"flex",flexDirection:"column",gap:12}}>
              <GiveKudosForm session={session} allUsers={users||[]} onSubmit={addKudo}/>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                {[["Total kudos",alive.length],["Visible",feed.length]].map(([l,v])=>(
                  <div key={l} style={{background:C.bg,borderRadius:10,padding:"10px 14px",border:`0.5px solid ${C.border}`}}>
                    <div style={{fontSize:20,fontWeight:600,color:C.text}}>{v}</div>
                    <div style={{fontSize:11,color:C.faint,marginTop:2}}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      )}

      {/* ══ MOD PANEL ══ */}
      {view==="mod" && isAdmin && (
        <div>
          {/* banner */}
          <div style={{background:C.redBg,border:`0.5px solid ${C.redBorder}`,borderRadius:12,padding:"12px 16px",marginBottom:20,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:18}}>🛡</span>
              <div>
                <div style={{fontSize:14,fontWeight:600,color:C.red}}>Moderation panel</div>
                <div style={{fontSize:12,color:"#993C1D"}}>Admin only · {session.name}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {[["kudos","Kudos"],["users",`Users (${(users||[]).length})`]].map(([t,l])=>(
                <button key={t} onClick={()=>setModTab(t)} style={{fontSize:12,fontWeight:500,padding:"5px 14px",borderRadius:8,border:"0.5px solid",borderColor:modTab===t?C.red:C.redBorder,background:modTab===t?C.red:"transparent",color:modTab===t?C.redBg:C.red,cursor:"pointer"}}>{l}</button>
              ))}
            </div>
          </div>

          {modTab==="kudos" && (
            <>
              {/* stats */}
              <div style={{display:"grid",gridTemplateColumns:mob?"repeat(2,1fr)":"repeat(4,1fr)",gap:10,marginBottom:16}}>
                {[["Total",kudos.length],["Visible",feed.length],["Hidden",hiddenCnt],["Deleted",delCnt]].map(([l,v])=>(
                  <div key={l} style={{background:C.bg,borderRadius:10,padding:"10px 14px",border:`0.5px solid ${C.border}`}}>
                    <div style={{fontSize:mob?18:22,fontWeight:600,color:C.text}}>{v}</div>
                    <div style={{fontSize:11,color:C.faint,marginTop:2}}>{l}</div>
                  </div>
                ))}
              </div>

              {/* filters + search */}
              <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
                {["all","visible","hidden","deleted"].map(f=>(
                  <button key={f} onClick={()=>setFilter(f)} style={{fontSize:12,fontWeight:500,padding:"5px 12px",borderRadius:999,border:"0.5px solid",borderColor:filter===f?C.text:C.border,background:filter===f?C.text:"transparent",color:filter===f?"#fff":C.sub,cursor:"pointer",textTransform:"capitalize"}}>{f}</button>
                ))}
                <div style={{marginLeft:"auto",position:"relative",flexShrink:0}}>
                  <span style={{position:"absolute",left:9,top:"50%",transform:"translateY(-50%)",fontSize:14,color:C.faint}}>🔍</span>
                  <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…"
                    style={{fontSize:13,padding:"6px 10px 6px 30px",borderRadius:999,border:`0.5px solid ${C.border}`,fontFamily:"inherit",color:C.text,width:mob?130:180,background:C.card}}/>
                </div>
              </div>

              {/* schema */}
              <details style={{marginBottom:16}}>
                <summary style={{fontSize:12,fontWeight:500,color:C.sub,cursor:"pointer",padding:"8px 12px",background:C.bg,borderRadius:8}}>📋 Database schema</summary>
                <pre style={{fontSize:11,background:"#1a1a1a",color:"#9FE1CB",padding:16,borderRadius:"0 0 8px 8px",overflow:"auto",lineHeight:1.7,margin:0,whiteSpace:"pre-wrap",wordBreak:"break-word"}}>{`CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,  -- bcrypt in production
  role          VARCHAR(20)  NOT NULL DEFAULT 'user'
                CHECK (role IN ('user','admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  last_login    TIMESTAMPTZ
);

CREATE TABLE kudos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "to"              VARCHAR(255) NOT NULL,
  "from"            VARCHAR(255) NOT NULL,
  from_id           UUID REFERENCES users(id),
  message           VARCHAR(500) NOT NULL
                    CHECK (char_length(trim(message)) > 0
                       AND char_length(message) <= 500),
  emoji             VARCHAR(10),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_visible        BOOLEAN     NOT NULL DEFAULT TRUE,
  moderated_by      VARCHAR(255),
  moderated_at      TIMESTAMPTZ,
  moderation_reason VARCHAR(100)
                    CHECK (moderation_reason IN (
                      'Inappropriate content','Spam','Repetitive',
                      'Off-topic','Harassment','Other')),
  moderation_note   TEXT,
  deleted_at        TIMESTAMPTZ
);`}</pre>
              </details>

              {modList.length===0 && <div style={{textAlign:"center",padding:"2.5rem",color:C.faint,fontSize:14}}>No kudos match this filter.</div>}
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {modList.map(k=>(
                  <ModRow key={k.id} kudo={k}
                    onHide={kudo=>setModal({kudo,action:"hide"})}
                    onDelete={kudo=>setModal({kudo,action:"delete"})}
                    onRestore={restore}/>
                ))}
              </div>
            </>
          )}

          {modTab==="users" && <UserTable users={users||[]} w={w}/>}
        </div>
      )}

      {modal && <ModModal kudo={modal.kudo} action={modal.action} onConfirm={confirmMod} onCancel={()=>setModal(null)}/>}
    </div>
  );
}