"use client";
import { useState, useEffect, useRef, useCallback } from "react";

// ─── PIECES ─────────────────────────────────────────────────────
const PIECES_ALL = [
  { id:"evm", name:"EVM++", desc:"Base execution layer for all Ritual compute", tier:"core", sym:"◆" },
  { id:"sched", name:"Sched Tx", desc:"Recurring execution without external keepers", tier:"core", sym:"◈" },
  { id:"resonance", name:"Resonance", desc:"Surplus-maximizing fee mechanism", tier:"consensus", sym:"◎" },
  { id:"symphony", name:"Symphony", desc:"Execute-once-verify-many-times consensus", tier:"consensus", sym:"♦" },
  { id:"sidecars", name:"Sidecars", desc:"Parallel execution for heterogeneous compute", tier:"sidecar", sym:"▣" },
  { id:"tee", name:"TEE", desc:"Privacy-preserving hardware enclaves", tier:"sidecar", sym:"▧" },
  { id:"llm", name:"LLM", desc:"Large language model inference on-chain", tier:"sidecar", sym:"▤" },
  { id:"zk", name:"ZK", desc:"Zero-knowledge proof generation", tier:"sidecar", sym:"▩" },
  { id:"nodespec", name:"Node Spec", desc:"Nodes specialize in AI, ZK, or TEE", tier:"consensus", sym:"▦" },
  { id:"guardians", name:"Guardians", desc:"Semantic firewall at node level", tier:"consensus", sym:"▥" },
  { id:"agents", name:"Agents", desc:"Autonomous on-chain smart agents", tier:"app", sym:"◇" },
  { id:"market", name:"Model Mkt", desc:"Verifiable AI model IP marketplace", tier:"app", sym:"◈" },
  { id:"infernet", name:"Infernet", desc:"8,000+ node oracle network", tier:"infra", sym:"◆" },
];

// Dependencies: key requires all values to be placed before it
const DEPS = {
  evm: [],
  sched: ["evm"],
  resonance: ["evm"],
  symphony: ["resonance"],
  sidecars: ["evm"],
  tee: ["sidecars"],
  llm: ["sidecars"],
  zk: ["sidecars"],
  nodespec: ["symphony","resonance"],
  guardians: ["nodespec"],
  agents: ["sched","tee","llm"],
  market: ["resonance"],
  infernet: ["evm"],
};

const DEP_MESSAGES = {
  evm: {},
  sched: { evm: "Scheduled Tx needs EVM++ as its base" },
  resonance: { evm: "Resonance runs on top of EVM++" },
  symphony: { resonance: "Symphony needs Resonance for node selection" },
  sidecars: { evm: "Sidecars extend the EVM++ execution layer" },
  tee: { sidecars: "TEE is a type of Execution Sidecar" },
  llm: { sidecars: "LLM runs as an Execution Sidecar" },
  zk: { sidecars: "ZK proving runs as an Execution Sidecar" },
  nodespec: { symphony: "Node Spec needs Symphony's verification", resonance: "Node Spec needs Resonance's matching" },
  guardians: { nodespec: "Guardians extend Node Specialization" },
  agents: { sched: "Agents need Scheduled Tx for lifecycle", tee: "Agents need TEE for key protection", llm: "Agents need LLM for decision-making" },
  market: { resonance: "Marketplace needs Resonance for pricing" },
  infernet: { evm: "Infernet connects to the EVM++ chain" },
};

const TIER_COLORS = {
  core: { border:"#5DCAA5", bg:"rgba(94,228,188,0.06)", text:"#5DCAA5" },
  consensus: { border:"#EF9F27", bg:"rgba(239,159,39,0.06)", text:"#EF9F27" },
  sidecar: { border:"#85B7EB", bg:"rgba(133,183,235,0.06)", text:"#85B7EB" },
  app: { border:"#ED93B1", bg:"rgba(237,147,177,0.06)", text:"#ED93B1" },
  infra: { border:"#B4B2A9", bg:"rgba(180,178,169,0.06)", text:"#B4B2A9" },
};

const DIFFICULTIES = {
  easy: { label:"Easy", pieces:["evm","sidecars","tee","llm","resonance","symphony","agents"], time:60 },
  medium: { label:"Medium", pieces:["evm","sched","sidecars","tee","llm","zk","resonance","symphony","nodespec","agents"], time:90 },
  hard: { label:"Hard", pieces: PIECES_ALL.map(p=>p.id), time:120 },
};

// ─── SOUND ──────────────────────────────────────────────────────
const useSound = () => {
  const ctx = useRef(null);
  const getCtx = () => { if(!ctx.current) ctx.current = new(window.AudioContext||window.webkitAudioContext)(); return ctx.current; };
  const play = (f,d,t="sine",v=0.06) => {
    try { const c=getCtx(),o=c.createOscillator(),g=c.createGain(); o.type=t; o.frequency.value=f;
    g.gain.setValueAtTime(v,c.currentTime); g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+d); } catch(e){}
  };
  return {
    place: ()=>play(660,0.08,"sine",0.04),
    reject: ()=>{play(200,0.2,"square",0.05);setTimeout(()=>play(160,0.25,"square",0.04),100);},
    tick: (i)=>play(400+i*40,0.06,"sine",0.05),
    stop: ()=>{play(180,0.3,"sawtooth",0.06);},
    complete: ()=>{[523,587,659,698,784,880,988,1047].forEach((f,i)=>setTimeout(()=>play(f,0.15,"sine",0.05),i*70));},
    start: ()=>{play(440,0.1);setTimeout(()=>play(554,0.1),100);setTimeout(()=>play(659,0.15),200);},
    push: ()=>play(330,0.2,"triangle",0.04),
  };
};

// ─── MAIN ───────────────────────────────────────────────────────
export default function Page() {
  const [screen, setScreen] = useState("menu");
  const [diff, setDiff] = useState("medium");
  const [available, setAvailable] = useState([]);
  const [track, setTrack] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [phase, setPhase] = useState("place"); // place, run, done
  const [runIdx, setRunIdx] = useState(-1);
  const [runStopped, setRunStopped] = useState(false);
  const [stopReason, setStopReason] = useState("");
  const [score, setScore] = useState(0);
  const [rejects, setRejects] = useState(0);
  const [timer, setTimer] = useState(0);
  const [started, setStarted] = useState(false);
  const [pushCount, setPushCount] = useState(0);
  const sound = useSound();
  const runRef = useRef(null);

  const config = DIFFICULTIES[diff];
  const allPieces = config.pieces.map(id => PIECES_ALL.find(p=>p.id===id));

  // ── Init ──
  const startGame = () => {
    const shuffled = [...config.pieces].sort(()=>Math.random()-0.5);
    setAvailable(shuffled);
    setTrack([]); setPhase("place"); setRunIdx(-1); setRunStopped(false);
    setStopReason(""); setScore(0); setRejects(0); setTimer(config.time);
    setStarted(true); setPushCount(0); setFeedback(null);
    setScreen("game"); sound.start();
  };

  // ── Timer ──
  useEffect(() => {
    if (screen!=="game"||phase!=="place"||!started||timer<=0) return;
    const iv = setInterval(()=>setTimer(t=>t-1),1000);
    return ()=>clearInterval(iv);
  },[screen,phase,started,timer]);

  // ── Place piece ──
  const placePiece = (pieceId) => {
    if (phase !== "place") return;
    const piece = PIECES_ALL.find(p=>p.id===pieceId);
    const placedIds = track.map(t=>t.id);
    const deps = DEPS[pieceId] || [];
    const missing = deps.filter(d => !placedIds.includes(d) && config.pieces.includes(d));

    if (missing.length > 0) {
      const dep = missing[0];
      const msg = DEP_MESSAGES[pieceId]?.[dep] || `${piece.name} needs ${PIECES_ALL.find(p=>p.id===dep)?.name} first`;
      setFeedback({ type:"reject", msg });
      setRejects(r=>r+1);
      sound.reject();
      setTimeout(()=>setFeedback(null), 2000);
      return;
    }

    setTrack(prev => [...prev, piece]);
    setAvailable(prev => prev.filter(id=>id!==pieceId));
    setFeedback({ type:"ok", msg:`${piece.name} placed` });
    sound.place();
    setTimeout(()=>setFeedback(null), 1200);
  };

  // ── Remove from track ──
  const removePiece = (idx) => {
    if (phase !== "place") return;
    const removed = track[idx];
    // Check if anything after this depends on it
    const remaining = track.slice(idx+1);
    // Remove this and everything after that depends on it
    const toRemove = [removed];
    let newTrack = [...track];
    newTrack.splice(idx, 1);
    // Validate remaining
    const invalid = [];
    const validIds = newTrack.slice(0,idx).map(t=>t.id);
    for (let i=idx; i<newTrack.length; i++) {
      const deps = DEPS[newTrack[i].id]||[];
      const missing = deps.filter(d=>!validIds.includes(d)&&config.pieces.includes(d));
      if (missing.length>0) invalid.push(newTrack[i]);
      else validIds.push(newTrack[i].id);
    }
    const finalTrack = newTrack.filter(t=>!invalid.includes(t));
    const returnPieces = [removed, ...invalid];
    setTrack(finalTrack);
    setAvailable(prev => [...prev, ...returnPieces.map(p=>p.id)]);
  };

  // ── Push ──
  const pushDominos = () => {
    if (track.length !== config.pieces.length) return;
    setPhase("run"); setRunIdx(0); setRunStopped(false);
    setPushCount(p=>p+1); sound.push();
  };

  // ── Run animation ──
  useEffect(() => {
    if (phase!=="run"||runIdx<0||runStopped) return;
    if (runIdx >= track.length) {
      // Complete!
      let pts = track.length * (rejects === 0 ? 50 : 20);
      if (pushCount === 1) pts += 200; else pts += 50;
      if (timer > 0) pts += Math.floor(timer * 2);
      setScore(pts); setPhase("done"); sound.complete();
      return;
    }
    runRef.current = setTimeout(() => {
      sound.tick(runIdx);
      // Validate this piece at this position
      const placedBefore = track.slice(0, runIdx).map(t=>t.id);
      const cur = track[runIdx];
      const deps = DEPS[cur.id]||[];
      const missing = deps.filter(d=>!placedBefore.includes(d)&&config.pieces.includes(d));
      if (missing.length > 0) {
        const dep = missing[0];
        const msg = DEP_MESSAGES[cur.id]?.[dep] || `${cur.name} needs ${PIECES_ALL.find(p=>p.id===dep)?.name}`;
        setRunStopped(true); setStopReason(msg); sound.stop();
        return;
      }
      setRunIdx(i=>i+1);
    }, 300);
    return ()=>clearTimeout(runRef.current);
  },[phase,runIdx,runStopped,track]);

  // ── Fix after stop ──
  const fixAfterStop = () => {
    setPhase("place"); setRunIdx(-1); setRunStopped(false); setStopReason("");
  };

  const grade = score>=700?"S":score>=500?"A":score>=300?"B":"C";
  const gradeLabel = score>=700?"Chain Architect":score>=500?"Protocol Builder":score>=300?"Node Runner":"Observer";

  // ─── MENU ─────────────────────────────────────────────────────
  if (screen==="menu") return (
    <div style={S.wrap}>
      <div style={S.gridBg}/><div style={S.glowOrb}/>
      <div style={S.mc}>
        <div style={S.logoDiamond}>◆</div>
        <h1 style={S.title}>RITUAL</h1>
        <h2 style={S.sub}>DOMINO</h2>
        <p style={S.tag}>Place the pieces. Push. Watch them fall.</p>
        <div style={{marginTop:44,marginBottom:36}}>
          <p style={S.dl}>DIFFICULTY</p>
          <div style={S.dr}>{["easy","medium","hard"].map(d=>(
            <button key={d} onClick={()=>setDiff(d)} style={{
              ...S.dc, borderColor:diff===d?"#5DCAA5":"rgba(255,255,255,0.04)",
              background:diff===d?"rgba(94,228,188,0.06)":"rgba(255,255,255,0.01)",
            }}>
              <span style={{fontSize:24}}>{d==="easy"?"7":d==="medium"?"10":"13"}</span>
              <span style={{fontSize:12,fontWeight:700,color:"#fff",marginTop:4}}>{DIFFICULTIES[d].label}</span>
              <span style={{fontSize:10,color:"rgba(255,255,255,0.25)"}}>{DIFFICULTIES[d].pieces.length} pieces · {DIFFICULTIES[d].time}s</span>
            </button>
          ))}</div>
        </div>
        <button onClick={startGame} style={S.pb}>START →</button>
        <div style={S.rb}>
          <p style={S.rh}>HOW IT WORKS</p>
          <p style={S.rt}>Drag pieces onto the track in dependency order. EVM++ must come before Sidecars. Sidecars before TEE. Wrong order? The piece bounces back and tells you why. Place all pieces, then push. If the chain falls all the way through — you win.</p>
        </div>
      </div>
      <style>{anims}</style>
    </div>
  );

  // ─── GAME ─────────────────────────────────────────────────────
  if (screen==="game" && phase!=="done") return (
    <div style={S.gw}>
      {/* HUD */}
      <div style={S.hud}>
        <div style={S.hl}>
          <span style={S.hudBadge}>{track.length}/{config.pieces.length}</span>
          <span style={{fontSize:13,fontWeight:700,color:"#fff"}}>Ritual Domino</span>
          <span style={{fontSize:10,color:"rgba(255,255,255,0.2)"}}>{config.label}</span>
        </div>
        <div style={S.hr}>
          {rejects>0&&<span style={S.hudReject}>✗ {rejects}</span>}
          <span style={{...S.hudTimer,color:timer<15?"#ff453a":"rgba(255,255,255,0.4)"}}>{timer}s</span>
        </div>
      </div>

      <div style={S.mainCol}>
        {/* Track */}
        <div style={S.trackSection}>
          <div style={S.trackLabel}>DOMINO TRACK</div>
          <div style={S.trackScroll}>
            <div style={S.trackInner}>
              {track.map((piece,i) => {
                const tc = TIER_COLORS[piece.tier];
                const fallen = phase==="run" && i < runIdx;
                const falling = phase==="run" && i === runIdx && !runStopped;
                const stopped = phase==="run" && runStopped && i === runIdx;
                const waiting = phase==="run" && i > runIdx;
                return (
                  <div key={piece.id+"-t-"+i} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                    <div onClick={()=>phase==="place"&&removePiece(i)} style={{
                      ...S.domino,
                      borderColor: stopped ? "#ff453a" : fallen ? "rgba(94,228,188,0.3)" : tc.border,
                      background: stopped ? "rgba(255,69,58,0.08)" : fallen ? "rgba(94,228,188,0.04)" : tc.bg,
                      transform: fallen ? "rotate(85deg) scale(0.9)" : falling ? "rotate(45deg)" : stopped ? "rotate(15deg)" : "rotate(0deg)",
                      opacity: fallen ? 0.5 : waiting ? 0.6 : 1,
                      cursor: phase==="place" ? "pointer" : "default",
                      boxShadow: falling ? `0 0 16px ${tc.border}40` : stopped ? "0 0 16px rgba(255,69,58,0.3)" : "none",
                    }}>
                      <span style={{...S.dominoSym,color:stopped?"#ff453a":fallen?"#5DCAA5":tc.text}}>{piece.sym}</span>
                      <span style={{...S.dominoName,color:stopped?"#ff453a":fallen?"rgba(94,228,188,0.6)":tc.text}}>{piece.name}</span>
                    </div>
                    {fallen && <span style={S.dominoDesc}>{piece.desc}</span>}
                  </div>
                );
              })}
              {/* Empty slots */}
              {Array.from({length: config.pieces.length - track.length}).map((_,i) => (
                <div key={"empty-"+i} style={S.emptySlot}>
                  <span style={{fontSize:16,color:"rgba(255,255,255,0.04)"}}>?</span>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback */}
          {feedback && (
            <div style={{...S.feedbackBar, borderColor: feedback.type==="ok"?"rgba(94,228,188,0.3)":"rgba(255,69,58,0.3)", background: feedback.type==="ok"?"rgba(94,228,188,0.04)":"rgba(255,69,58,0.04)"}}>
              <span style={{color:feedback.type==="ok"?"#5DCAA5":"#ff453a",fontSize:12,fontWeight:600}}>{feedback.type==="ok"?"✓":"✗"} {feedback.msg}</span>
            </div>
          )}
          {runStopped && (
            <div style={{...S.feedbackBar, borderColor:"rgba(255,69,58,0.3)", background:"rgba(255,69,58,0.04)"}}>
              <span style={{color:"#ff453a",fontSize:12,fontWeight:600}}>Chain stopped: {stopReason}</span>
              <button onClick={fixAfterStop} style={S.fixBtn}>Fix →</button>
            </div>
          )}

          {/* Push button */}
          {phase==="place" && track.length===config.pieces.length && (
            <button onClick={pushDominos} style={S.pushBtn}>
              <span style={{letterSpacing:3}}>PUSH</span>
              <span style={{fontSize:18}}>▶</span>
            </button>
          )}
        </div>

        {/* Available pieces */}
        {phase==="place" && (
          <div style={S.availSection}>
            <div style={S.trackLabel}>AVAILABLE PIECES</div>
            <div style={S.availGrid}>
              {available.map(id => {
                const piece = PIECES_ALL.find(p=>p.id===id);
                const tc = TIER_COLORS[piece.tier];
                return (
                  <div key={id} onClick={()=>placePiece(id)} style={{
                    ...S.availPiece,
                    borderColor: tc.border+"60",
                    background: tc.bg,
                  }}>
                    <span style={{fontSize:16,color:tc.text}}>{piece.sym}</span>
                    <div style={{display:"flex",flexDirection:"column",gap:2}}>
                      <span style={{fontSize:11,fontWeight:700,color:"#fff",letterSpacing:0.5}}>{piece.name}</span>
                      <span style={{fontSize:9,color:"rgba(255,255,255,0.25)"}}>{piece.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <style>{anims}</style>
    </div>
  );

  // ─── DONE ─────────────────────────────────────────────────────
  return (
    <div style={S.wrap}>
      <div style={S.gridBg}/><div style={S.glowOrb}/>
      <div style={S.mc}>
        <div style={{fontSize:56,marginBottom:8}}>🏆</div>
        <h1 style={{...S.title,fontSize:36}}>COMPLETE</h1>
        <p style={{color:"rgba(255,255,255,0.25)",fontSize:12,marginTop:6}}>The chain fell all the way through</p>
        <div style={S.endGrid}>
          {[["Score",score],["Rejects",rejects],["Pushes",pushCount],["Grade",`${grade} · ${gradeLabel}`]].map(([l,v],i)=>(
            <div key={i} style={S.endCell}>
              <span style={S.endLabel}>{l}</span>
              <span style={{...S.endVal,color:i===3?"#ffd60a":"#fff"}}>{v}</span>
            </div>
          ))}
        </div>
        {/* Final chain */}
        <div style={{marginTop:16}}>
          <div style={S.trackLabel}>COMPLETED CHAIN</div>
          <div style={{display:"flex",gap:6,justifyContent:"center",flexWrap:"wrap",marginTop:8}}>
            {track.map((p,i) => {
              const tc = TIER_COLORS[p.tier];
              return (
                <div key={i} style={{...S.miniDomino,borderColor:tc.border,background:tc.bg}}>
                  <span style={{fontSize:8,fontWeight:700,color:tc.text,letterSpacing:0.5}}>{p.name}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div style={{display:"flex",gap:12,justifyContent:"center",marginTop:24}}>
          <button onClick={startGame} style={S.pb}>AGAIN →</button>
          <button onClick={()=>setScreen("menu")} style={{...S.pb,background:"rgba(255,255,255,0.03)",boxShadow:"none",color:"rgba(255,255,255,0.35)"}}>MENU</button>
        </div>
      </div>
      <style>{anims}</style>
    </div>
  );
}

const anims = `
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulseGlow{0%,100%{box-shadow:0 0 8px rgba(94,228,188,0.2)}50%{box-shadow:0 0 20px rgba(94,228,188,0.4)}}
`;

const S = {
  wrap:{minHeight:"100vh",background:"#050505",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'SF Pro Display','Helvetica Neue',-apple-system,sans-serif",color:"#fff",padding:24,position:"relative",overflow:"hidden"},
  gridBg:{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(94,228,188,0.02) 1px, transparent 1px)",backgroundSize:"24px 24px",pointerEvents:"none"},
  glowOrb:{position:"absolute",width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(94,228,188,.05) 0%,transparent 60%)",top:"20%",left:"55%",transform:"translate(-50%,-50%)",pointerEvents:"none"},
  mc:{maxWidth:500,width:"100%",textAlign:"center",position:"relative",zIndex:1},
  logoDiamond:{fontSize:28,color:"#5ee4bc",marginBottom:16,animation:"bob 3s ease-in-out infinite"},
  title:{fontSize:48,fontWeight:800,letterSpacing:16,margin:0,color:"#5ee4bc"},
  sub:{fontSize:13,fontWeight:300,letterSpacing:12,color:"rgba(255,255,255,.2)",margin:"4px 0 0"},
  tag:{fontSize:12,color:"rgba(255,255,255,.15)",marginTop:20,letterSpacing:1},
  dl:{fontSize:8,letterSpacing:4,color:"rgba(255,255,255,.15)",marginBottom:14,textTransform:"uppercase"},
  dr:{display:"flex",gap:10,justifyContent:"center"},
  dc:{background:"rgba(255,255,255,.01)",border:"2px solid rgba(255,255,255,.04)",borderRadius:14,padding:"18px 16px",cursor:"pointer",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center",gap:2,flex:1,transition:"all .3s"},
  pb:{background:"rgba(94,228,188,.08)",color:"#5ee4bc",border:"1px solid rgba(94,228,188,.18)",borderRadius:10,padding:"13px 36px",fontSize:13,fontWeight:700,cursor:"pointer",letterSpacing:3,boxShadow:"0 4px 24px rgba(94,228,188,.06)",display:"inline-flex",alignItems:"center",gap:8,transition:"all .2s"},
  rb:{marginTop:36,padding:"16px 20px",background:"rgba(255,255,255,.01)",borderRadius:14,border:"1px solid rgba(255,255,255,.03)",textAlign:"left"},
  rh:{fontSize:8,letterSpacing:3,color:"rgba(255,255,255,.15)",marginBottom:8,marginTop:0,textTransform:"uppercase"},
  rt:{fontSize:12,color:"rgba(255,255,255,.25)",lineHeight:1.9,margin:0},

  gw:{height:"100vh",background:"#050505",fontFamily:"'SF Pro Display','Helvetica Neue',-apple-system,sans-serif",color:"#fff",display:"flex",flexDirection:"column",overflow:"hidden"},
  hud:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 20px",borderBottom:"1px solid rgba(255,255,255,.03)",background:"rgba(5,5,5,.8)",backdropFilter:"blur(16px)",flexShrink:0,zIndex:5},
  hl:{display:"flex",alignItems:"center",gap:12},
  hr:{display:"flex",alignItems:"center",gap:12},
  hudBadge:{width:36,height:36,borderRadius:10,background:"rgba(94,228,188,.06)",border:"1px solid rgba(94,228,188,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,color:"#5ee4bc"},
  hudReject:{fontSize:11,color:"#ff453a",fontWeight:700},
  hudTimer:{fontSize:14,fontWeight:800,fontVariantNumeric:"tabular-nums"},

  mainCol:{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",padding:"16px 24px"},

  trackSection:{marginBottom:16},
  trackLabel:{fontSize:8,letterSpacing:3,color:"rgba(255,255,255,.1)",marginBottom:10,textTransform:"uppercase"},
  trackScroll:{overflowX:"auto",paddingBottom:8},
  trackInner:{display:"flex",gap:10,alignItems:"flex-end",minHeight:160,paddingTop:20},

  domino:{width:70,height:110,borderRadius:10,border:"1.5px solid",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6,transition:"all 0.35s cubic-bezier(0.4,0,0.2,1)",transformOrigin:"bottom center",flexShrink:0},
  dominoSym:{fontSize:20,transition:"color 0.3s"},
  dominoName:{fontSize:9,fontWeight:700,letterSpacing:0.8,transition:"color 0.3s",textAlign:"center"},
  dominoDesc:{fontSize:7,color:"rgba(94,228,188,0.4)",textAlign:"center",maxWidth:70,lineHeight:1.3,animation:"fadeIn 0.3s ease"},

  emptySlot:{width:70,height:110,borderRadius:10,border:"1.5px dashed rgba(255,255,255,0.04)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},

  feedbackBar:{padding:"8px 16px",borderRadius:8,border:"1px solid",marginTop:10,display:"flex",alignItems:"center",justifyContent:"space-between",animation:"fadeIn 0.2s ease"},
  fixBtn:{background:"rgba(255,69,58,0.1)",color:"#ff453a",border:"1px solid rgba(255,69,58,0.2)",borderRadius:6,padding:"4px 14px",fontSize:11,fontWeight:700,cursor:"pointer",letterSpacing:1},

  pushBtn:{marginTop:14,background:"rgba(94,228,188,.1)",color:"#5ee4bc",border:"1px solid rgba(94,228,188,.25)",borderRadius:10,padding:"12px 32px",fontSize:14,fontWeight:700,cursor:"pointer",letterSpacing:4,display:"flex",alignItems:"center",gap:10,margin:"14px auto 0",boxShadow:"0 0 20px rgba(94,228,188,0.1)",animation:"pulseGlow 2s ease-in-out infinite"},

  availSection:{flex:1,overflow:"auto"},
  availGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:8},
  availPiece:{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:10,border:"1px solid",cursor:"pointer",transition:"all 0.2s"},

  miniDomino:{padding:"4px 10px",borderRadius:6,border:"1px solid"},

  endGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,margin:"24px 0",textAlign:"left"},
  endCell:{background:"rgba(255,255,255,.015)",borderRadius:12,padding:14,display:"flex",flexDirection:"column",gap:4,border:"1px solid rgba(255,255,255,.03)"},
  endLabel:{fontSize:8,color:"rgba(255,255,255,.15)",letterSpacing:2,textTransform:"uppercase"},
  endVal:{fontSize:22,fontWeight:800},
};
