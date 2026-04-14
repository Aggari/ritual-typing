"use client";
import { useState, useEffect, useRef, useCallback } from "react";

const ROUNDS = [
  { id:"evm", name:"EVM++", text:"EVM++ extends the Ethereum Virtual Machine with expressive compute precompiles", group:"core" },
  { id:"sched", name:"Scheduled Tx", text:"Scheduled transactions enable recurring execution without external keepers", group:"core" },
  { id:"resonance", name:"Resonance", text:"Resonance matches transactions to nodes through surplus-maximizing brokers", group:"consensus" },
  { id:"symphony", name:"Symphony", text:"Symphony reduces replicated execution through execute-once-verify-many-times", group:"consensus" },
  { id:"sidecars", name:"Sidecars", text:"Execution sidecars run parallel to the client for heterogeneous compute", group:"sidecar" },
  { id:"tee", name:"TEE", text:"TEE sidecars run sensitive code inside hardware enclaves for privacy", group:"sidecar" },
  { id:"llm", name:"LLM", text:"LLM inference supports any model architecture and any inference engine", group:"sidecar" },
  { id:"zk", name:"ZK", text:"The ZK sidecar generates zero-knowledge proofs for verifiable computation", group:"sidecar" },
  { id:"guardians", name:"Guardians", text:"Guardians filter node requests using embedding distance as semantic criteria", group:"consensus" },
  { id:"nodespec", name:"Node Spec.", text:"Nodes specialize in AI or ZK or TEE workloads for optimized execution", group:"consensus" },
  { id:"agents", name:"Smart Agents", text:"Smart agents live on-chain with all execution logic inside a smart contract", group:"app" },
  { id:"market", name:"Model Mkt", text:"The model marketplace enables verifiable IP trading with on-chain provenance", group:"app" },
  { id:"infernet", name:"Infernet", text:"Infernet is a decentralized oracle network with over eight thousand nodes", group:"infra" },
];

const BOTS = {
  1:{name:"Infernet Bot",wpm:45,emoji:"🤖",col:"#5DCAA5"},
  2:{name:"Resonance Bot",wpm:65,emoji:"⚡",col:"#ff9500"},
  3:{name:"Symphony Bot",wpm:90,emoji:"🔥",col:"#ff2d55"},
};

const CONNS = [
  ["infernet","evm"],["evm","sidecars"],["evm","sched"],["evm","resonance"],["evm","symphony"],
  ["sidecars","tee"],["sidecars","llm"],["sidecars","zk"],
  ["resonance","symphony"],["resonance","nodespec"],["symphony","nodespec"],["nodespec","guardians"],
  ["sched","agents"],["tee","agents"],["llm","agents"],
  ["resonance","market"],["market","evm"],
];

// Sound synth
const useSound = () => {
  const ctx = useRef(null);
  const getCtx = () => {
    if (!ctx.current) ctx.current = new (window.AudioContext || window.webkitAudioContext)();
    return ctx.current;
  };
  const play = (freq, dur, type="sine", vol=0.08) => {
    try {
      const c = getCtx(); const o = c.createOscillator(); const g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    } catch(e) {}
  };
  return {
    tick: () => play(880, 0.04, "sine", 0.03),
    error: () => play(220, 0.15, "square", 0.06),
    win: () => { play(523, 0.12); setTimeout(()=>play(659,0.12),100); setTimeout(()=>play(784,0.2),200); },
    lose: () => { play(330, 0.15, "sawtooth", 0.05); setTimeout(()=>play(260,0.25,"sawtooth",0.05),150); },
    activate: () => { play(660, 0.08, "sine", 0.04); setTimeout(()=>play(880,0.12,"sine",0.04),80); },
    complete: () => { [523,587,659,698,784,880,988,1047].forEach((f,i)=>setTimeout(()=>play(f,0.15,"sine",0.05),i*80)); },
    start: () => { play(440,0.1); setTimeout(()=>play(554,0.1),100); setTimeout(()=>play(659,0.15),200); },
  };
};

// Architecture node positions (percentages for responsive)
const NODES = {
  infernet: { x: 50, y: 4, w: 18, h: 8, label: "INFERNET", sub: "Oracle · 8000+ nodes" },
  evm: { x: 35, y: 20, w: 30, h: 12, label: "EVM++ CORE", sub: "Extended virtual machine" },
  sched: { x: 22, y: 36, w: 16, h: 7, label: "SCHED TX", sub: "Auto execution" },
  resonance: { x: 4, y: 20, w: 18, h: 8, label: "RESONANCE", sub: "Fee mechanism" },
  symphony: { x: 78, y: 20, w: 18, h: 8, label: "SYMPHONY", sub: "Consensus" },
  sidecars: { x: 35, y: 46, w: 30, h: 8, label: "EXECUTION SIDECARS", sub: "Heterogeneous compute" },
  tee: { x: 22, y: 58, w: 12, h: 7, label: "TEE", sub: "Privacy" },
  llm: { x: 38, y: 58, w: 12, h: 7, label: "LLM", sub: "Language AI" },
  zk: { x: 54, y: 58, w: 12, h: 7, label: "ZK", sub: "Zero knowledge" },
  nodespec: { x: 78, y: 36, w: 18, h: 7, label: "NODE SPEC", sub: "Specialization" },
  guardians: { x: 78, y: 48, w: 18, h: 7, label: "GUARDIANS", sub: "Semantic firewall" },
  agents: { x: 4, y: 78, w: 20, h: 8, label: "SMART AGENTS", sub: "Autonomous on-chain" },
  market: { x: 40, y: 78, w: 20, h: 8, label: "MODEL MKT", sub: "IP marketplace" },
};

const LINES = [
  { from:"infernet", to:"evm", fx:59, fy:12, tx:50, ty:20 },
  { from:"evm", to:"sidecars", fx:50, fy:32, tx:50, ty:46 },
  { from:"evm", to:"resonance", fx:35, fy:26, tx:22, ty:24 },
  { from:"evm", to:"symphony", fx:65, fy:26, tx:78, ty:24 },
  { from:"evm", to:"sched", fx:40, fy:32, tx:30, ty:36 },
  { from:"sidecars", to:"tee", fx:40, fy:54, tx:28, ty:58 },
  { from:"sidecars", to:"llm", fx:50, fy:54, tx:44, ty:58 },
  { from:"sidecars", to:"zk", fx:58, fy:54, tx:60, ty:58 },
  { from:"resonance", to:"symphony", fx:22, fy:24, tx:78, ty:24, curved:true },
  { from:"resonance", to:"nodespec", fx:18, fy:28, tx:78, ty:40 },
  { from:"symphony", to:"nodespec", fx:87, fy:28, tx:87, ty:36 },
  { from:"nodespec", to:"guardians", fx:87, fy:43, tx:87, ty:48 },
  { from:"sched", to:"agents", fx:26, fy:43, tx:14, ty:78 },
  { from:"tee", to:"agents", fx:24, fy:65, tx:16, ty:78 },
  { from:"llm", to:"agents", fx:40, fy:65, tx:20, ty:82 },
  { from:"resonance", to:"market", fx:13, fy:28, tx:45, ty:78 },
];

export default function Page() {
  const [screen, setScreen] = useState("menu");
  const [diff, setDiff] = useState(2);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState("ready");
  const [typed, setTyped] = useState("");
  const [totalChars, setTotalChars] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [wpm, setWpm] = useState(0);
  const [botProg, setBotProg] = useState(0);
  const [botDone, setBotDone] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [roundsWon, setRoundsWon] = useState(0);
  const [active, setActive] = useState(new Set());
  const [roundResult, setRoundResult] = useState(null);
  const [shakeErr, setShakeErr] = useState(false);
  const [lastActivated, setLastActivated] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const botRef = useRef(null);
  const inputRef = useRef(null);
  const sound = useSound();

  const cur = ROUNDS[round];
  const bot = BOTS[diff];
  const total = ROUNDS.length;
  const pProg = cur ? typed.length / cur.text.length : 0;

  const startGame = () => {
    setRound(0); setPhase("ready"); setTyped(""); setTotalChars(0); setTotalErrors(0);
    setScore(0); setCombo(0); setRoundsWon(0); setActive(new Set());
    setBotProg(0); setBotDone(false); setRoundResult(null); setLastActivated(null);
    setScreen("game");
    sound.start();
    setCountdown(3);
  };

  // Countdown
  useEffect(() => {
    if (screen !== "game" || countdown <= 0) return;
    if (countdown === 0) return;
    const t = setTimeout(() => {
      if (countdown === 1) { setCountdown(0); startRound(); }
      else setCountdown(c => c - 1);
    }, 700);
    return () => clearTimeout(t);
  }, [countdown, screen]);

  const startRound = () => {
    setTyped(""); setBotProg(0); setBotDone(false); setRoundResult(null);
    setPhase("typing"); setStartTime(Date.now());
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // Bot
  useEffect(() => {
    if (phase !== "typing") return;
    const text = cur.text;
    const cps = (bot.wpm * 5) / 60;
    const iv = 1000 / cps;
    const jit = diff === 1 ? 0.35 : diff === 2 ? 0.12 : 0.04;
    let pos = 0;
    botRef.current = setInterval(() => {
      if (pos >= text.length) { clearInterval(botRef.current); setBotDone(true); return; }
      if (Math.random() > jit) pos++;
      setBotProg(pos / text.length);
    }, iv);
    return () => clearInterval(botRef.current);
  }, [phase, round, diff]);

  // Typing
  const handleKey = useCallback((e) => {
    if (phase !== "typing") return;
    const text = cur.text;
    if (e.key === "Backspace") { setTyped(p => p.slice(0, -1)); return; }
    if (e.key.length !== 1) return;
    const idx = typed.length;
    if (idx >= text.length) return;
    if (e.key === text[idx]) {
      const nw = typed + e.key;
      setTyped(nw); setTotalChars(c => c + 1);
      sound.tick();
      const el = (Date.now() - startTime) / 1000 / 60;
      if (el > 0) setWpm(Math.round((nw.length / 5) / el));
      if (nw.length === text.length) { clearInterval(botRef.current); completeRound(!botDone); }
    } else {
      setTotalErrors(e => e + 1);
      setShakeErr(true); sound.error();
      setTimeout(() => setShakeErr(false), 300);
    }
  }, [phase, typed, cur, startTime, botDone]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const completeRound = (won) => {
    clearInterval(botRef.current);
    const nA = new Set([...active, cur.id]);
    setActive(nA); setLastActivated(cur.id);
    if (won) sound.win(); else sound.lose();
    sound.activate();
    let pts = won ? 100 : 30;
    const nC = won ? combo + 1 : 0;
    if (nC >= 3) pts = Math.floor(pts * (1 + nC * 0.25));
    const acc = totalChars > 0 ? Math.round(((totalChars - totalErrors) / totalChars) * 100) : 100;
    if (acc === 100) pts += 50; else if (acc >= 95) pts += 20;
    setScore(s => s + pts); setCombo(nC);
    if (won) setRoundsWon(r => r + 1);
    setRoundResult({ won, pts, wpm, acc });
    setPhase("result");
    setTimeout(() => {
      if (round + 1 >= total) { sound.complete(); setPhase("end"); }
      else { setRound(r => r + 1); setCountdown(2); }
    }, 2200);
  };

  useEffect(() => {
    if (botDone && phase === "typing") setTimeout(() => { if (phase === "typing") completeRound(false); }, 200);
  }, [botDone, phase]);

  const grade = score >= 1500 ? "S" : score >= 1100 ? "A" : score >= 700 ? "B" : "C";
  const gradeLabel = score >= 1500 ? "Ritual Architect" : score >= 1100 ? "Protocol Engineer" : score >= 700 ? "Node Builder" : "Script Kiddie";

  // ── Architecture Diagram ──
  const Arch = ({ size="large" }) => {
    const isOn = (id) => active.has(id);
    const isJust = (id) => lastActivated === id && phase === "result";
    const sm = size === "small";

    return (
      <div style={{ position:"relative", width:"100%", height:"100%", background:"rgba(8,12,10,0.95)", borderRadius:16, border:"1px solid rgba(94,228,188,0.08)", overflow:"hidden" }}>
        {/* Grid bg */}
        <div style={{ position:"absolute", inset:0, backgroundImage:"radial-gradient(rgba(94,228,188,0.03) 1px, transparent 1px)", backgroundSize:"20px 20px", opacity:0.5 }} />
        {/* Glow center */}
        <div style={{ position:"absolute", left:"50%", top:"50%", transform:"translate(-50%,-50%)", width:"60%", height:"60%", background:"radial-gradient(circle, rgba(94,228,188,0.04) 0%, transparent 70%)", borderRadius:"50%" }} />

        {/* Connection lines */}
        <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none" }}>
          {LINES.map((l, i) => {
            const on = isOn(l.from) && isOn(l.to);
            if (l.curved) {
              return <path key={i} d={`M ${l.fx}% ${l.fy}% Q 50% ${l.fy - 8}% ${l.tx}% ${l.ty}%`}
                fill="none" stroke={on ? "rgba(94,228,188,0.35)" : "rgba(255,255,255,0.03)"}
                strokeWidth={on ? 1.5 : 0.5} strokeDasharray={on ? "none" : "4 4"}
                style={{ transition:"all 0.8s" }} />;
            }
            return <line key={i} x1={`${l.fx}%`} y1={`${l.fy}%`} x2={`${l.tx}%`} y2={`${l.ty}%`}
              stroke={on ? "rgba(94,228,188,0.3)" : "rgba(255,255,255,0.03)"}
              strokeWidth={on ? 1.5 : 0.5} strokeDasharray={on ? "none" : "4 4"}
              style={{ transition:"all 0.8s" }} />;
          })}
          {/* Animated data flow dots on active connections */}
          {LINES.filter(l => isOn(l.from) && isOn(l.to)).map((l, i) => (
            <circle key={`dot-${i}`} r="2" fill="#5ee4bc" opacity="0.6">
              <animateMotion dur={`${2 + i * 0.3}s`} repeatCount="indefinite"
                path={l.curved ? `M ${l.fx * 4.2} ${l.fy * 2.8} Q ${50 * 4.2} ${(l.fy - 8) * 2.8} ${l.tx * 4.2} ${l.ty * 2.8}` : `M ${l.fx * 4.2} ${l.fy * 2.8} L ${l.tx * 4.2} ${l.ty * 2.8}`} />
            </circle>
          ))}
        </svg>

        {/* Nodes */}
        {Object.entries(NODES).map(([id, n]) => {
          const on = isOn(id);
          const just = isJust(id);
          const isContainer = id === "evm" || id === "sidecars";
          return (
            <div key={id} style={{
              position:"absolute", left:`${n.x}%`, top:`${n.y}%`, width:`${n.w}%`, height:`${n.h}%`,
              background: on ? (isContainer ? "rgba(94,228,188,0.06)" : "rgba(94,228,188,0.1)") : "rgba(255,255,255,0.015)",
              border: `1px solid ${on ? "rgba(94,228,188,0.4)" : "rgba(255,255,255,0.04)"}`,
              borderRadius: isContainer ? 12 : 8,
              display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
              transition:"all 0.6s cubic-bezier(0.4,0,0.2,1)",
              transform: just ? "scale(1.08)" : "scale(1)",
              boxShadow: on ? "0 0 20px rgba(94,228,188,0.15), inset 0 0 20px rgba(94,228,188,0.03)" : "none",
              zIndex: isContainer ? 1 : 2,
            }}>
              {/* Pulse ring on activation */}
              {just && <div style={{
                position:"absolute", inset:-4, borderRadius: isContainer ? 16 : 12,
                border:"2px solid rgba(94,228,188,0.5)",
                animation:"pulseRing 1s ease-out forwards",
              }} />}
              <span style={{
                fontSize: sm ? 7 : (isContainer ? 10 : 9),
                fontWeight:700, letterSpacing: 1.5,
                color: on ? "#5ee4bc" : "rgba(255,255,255,0.08)",
                transition:"color 0.6s", textAlign:"center", lineHeight:1.2,
              }}>{n.label}</span>
              {!sm && <span style={{
                fontSize: 7, color: on ? "rgba(94,228,188,0.5)" : "rgba(255,255,255,0.04)",
                marginTop: 2, transition:"color 0.6s", letterSpacing: 0.5,
              }}>{n.sub}</span>}
              {/* Status indicator */}
              {on && <div style={{
                position:"absolute", top:3, right:4, width:5, height:5, borderRadius:"50%",
                background:"#5ee4bc", boxShadow:"0 0 6px #5ee4bc",
                animation:"blink 2s ease-in-out infinite",
              }} />}
            </div>
          );
        })}

        {/* Online overlay */}
        {active.size >= total && (
          <div style={{
            position:"absolute", inset:0, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", background:"rgba(5,5,5,0.75)",
            borderRadius:16, zIndex:10, animation:"fadeIn 1s ease",
          }}>
            <div style={{ width:48, height:48, borderRadius:"50%", border:"2px solid #5ee4bc", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:12, animation:"pulseGlow 2s ease-in-out infinite" }}>
              <span style={{ color:"#5ee4bc", fontSize:20 }}>◆</span>
            </div>
            <span style={{ color:"#5ee4bc", fontSize:16, fontWeight:700, letterSpacing:4 }}>RITUAL CHAIN</span>
            <span style={{ color:"rgba(94,228,188,0.6)", fontSize:11, letterSpacing:6, marginTop:4 }}>ONLINE</span>
          </div>
        )}
      </div>
    );
  };

  // ─── MENU ─────────────────────────────────────────────────────
  if (screen === "menu") return (
    <div style={S.wrap}>
      <div style={S.gridBg} />
      <div style={S.glowOrb} />
      <div style={S.mc}>
        <div style={S.logoDiamond}>◆</div>
        <h1 style={S.title}>RITUAL</h1>
        <h2 style={S.sub}>TYPE RACER</h2>
        <p style={S.tag}>Type faster than the bot. Build the architecture.</p>
        <div style={{ marginTop:44, marginBottom:36 }}>
          <p style={S.dl}>SELECT OPPONENT</p>
          <div style={S.dr}>{[1,2,3].map(d => (
            <button key={d} onClick={() => setDiff(d)} style={{
              ...S.dc,
              borderColor: diff === d ? BOTS[d].col : "rgba(255,255,255,0.04)",
              background: diff === d ? `${BOTS[d].col}0D` : "rgba(255,255,255,0.01)",
              boxShadow: diff === d ? `0 0 20px ${BOTS[d].col}15` : "none",
            }}>
              <span style={{ fontSize:28 }}>{BOTS[d].emoji}</span>
              <span style={{ fontSize:12, fontWeight:700, color:"#fff", marginTop:6 }}>{BOTS[d].name}</span>
              <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)" }}>{BOTS[d].wpm} WPM</span>
            </button>
          ))}</div>
        </div>
        <button onClick={startGame} style={S.pb}>
          <span style={{ letterSpacing:4 }}>START RACE</span>
          <span style={{ marginLeft:8, fontSize:16 }}>→</span>
        </button>
        <div style={S.rb}>
          <p style={S.rh}>HOW IT WORKS</p>
          <p style={S.rt}>13 rounds. Each round: a sentence about Ritual's architecture. You and the bot type simultaneously. Win the round to score points. Every completion lights up a component in the system diagram. Build the full stack.</p>
        </div>
      </div>
      <style>{animations}</style>
    </div>
  );

  // ─── GAME ─────────────────────────────────────────────────────
  if (screen === "game" && phase !== "end") {
    const text = cur?.text || "";
    const acc = totalChars > 0 ? Math.round(((totalChars - totalErrors) / Math.max(totalChars,1)) * 100) : 100;

    return (
      <div style={S.gw} onClick={() => inputRef.current?.focus()}>
        <input ref={inputRef} style={{ position:"absolute", opacity:0, pointerEvents:"none" }} readOnly />
        {/* HUD */}
        <div style={S.hud}>
          <div style={S.hl}>
            <div style={S.hudRoundBadge}>{round + 1}<span style={{ opacity:0.4 }}>/{total}</span></div>
            <div style={{ display:"flex", flexDirection:"column" }}>
              <span style={S.hudName}>{cur?.name}</span>
              <span style={{ fontSize:9, color:"rgba(255,255,255,0.15)", letterSpacing:1 }}>{cur?.group.toUpperCase()}</span>
            </div>
          </div>
          <div style={S.hr}>
            <span style={S.hudScore}>◆ {score}</span>
            {combo >= 2 && <span style={S.hudCombo}>COMBO ×{combo}</span>}
          </div>
        </div>

        <div style={S.mainRow}>
          {/* Architecture */}
          <div style={S.archCol}>
            <div style={S.archHeader}>
              <span style={S.archLabel}>SYSTEM ARCHITECTURE</span>
              <span style={S.archCount}>{active.size}/{total}</span>
            </div>
            <div style={S.archBox}><Arch /></div>
          </div>

          {/* Race + Typing */}
          <div style={S.raceCol}>
            {/* Track */}
            <div style={S.trackSection}>
              <div style={S.trackRow}>
                <div style={S.trackMeta}>
                  <span style={{ fontSize:16 }}>{bot.emoji}</span>
                  <span style={S.trackName}>{bot.name}</span>
                </div>
                <div style={S.trackBar}>
                  <div style={{ ...S.trackFill, width:`${botProg * 100}%`, background:"rgba(255,255,255,0.15)" }} />
                </div>
                <span style={S.trackPct}>{Math.round(botProg * 100)}%</span>
              </div>
              <div style={S.trackRow}>
                <div style={S.trackMeta}>
                  <span style={{ fontSize:16 }}>🧑‍💻</span>
                  <span style={S.trackName}>You</span>
                </div>
                <div style={S.trackBar}>
                  <div style={{ ...S.trackFill, width:`${pProg * 100}%`, background:"#5ee4bc", boxShadow: pProg > 0 ? "0 0 8px rgba(94,228,188,0.4)" : "none" }} />
                </div>
                <span style={{ ...S.trackPct, color: pProg > botProg ? "#5ee4bc" : "rgba(255,255,255,0.3)" }}>{Math.round(pProg * 100)}%</span>
              </div>
            </div>

            {/* Typing */}
            <div style={{ ...S.typeWrap, animation: shakeErr ? "shake 0.3s ease" : "none" }}>
              {phase === "typing" && (
                <>
                  <div style={S.typeText}>
                    {text.split("").map((ch, i) => (
                      <span key={i} style={{
                        color: i < typed.length ? "#5ee4bc" : i === typed.length ? "#fff" : "rgba(255,255,255,0.12)",
                        borderBottom: i === typed.length ? "2px solid #5ee4bc" : "2px solid transparent",
                        paddingBottom:3, transition:"color 0.05s",
                      }}>{ch}</span>
                    ))}
                  </div>
                  <div style={S.typeStats}>
                    <div style={S.statPill}><span style={S.statLabel}>WPM</span><span style={S.statVal}>{wpm}</span></div>
                    <div style={S.statPill}><span style={S.statLabel}>ACC</span><span style={S.statVal}>{acc}%</span></div>
                    <div style={S.statPill}><span style={S.statLabel}>COMBO</span><span style={S.statVal}>{combo}</span></div>
                  </div>
                </>
              )}
              {countdown > 0 && (
                <div style={S.countdownWrap}>
                  <span style={S.countdownNum}>{countdown}</span>
                </div>
              )}
              {phase === "result" && roundResult && (
                <div style={S.resultWrap}>
                  <div style={{ ...S.resultBadge, background: roundResult.won ? "rgba(94,228,188,0.1)" : "rgba(255,69,58,0.1)", borderColor: roundResult.won ? "rgba(94,228,188,0.3)" : "rgba(255,69,58,0.3)" }}>
                    <span style={{ fontSize:13, fontWeight:700, color: roundResult.won ? "#5ee4bc" : "#ff453a", letterSpacing:2 }}>
                      {roundResult.won ? "ROUND WON" : "ROUND LOST"}
                    </span>
                  </div>
                  <div style={S.resultRow}>
                    <span style={S.resultStat}>WPM {roundResult.wpm}</span>
                    <span style={S.resultStat}>ACC {roundResult.acc}%</span>
                    <span style={{ ...S.resultStat, color: roundResult.won ? "#5ee4bc" : "#ff453a" }}>+{roundResult.pts}</span>
                  </div>
                  <p style={S.resultDesc}>{cur?.name}: {text}</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <style>{animations}</style>
      </div>
    );
  }

  // ─── END ──────────────────────────────────────────────────────
  return (
    <div style={S.wrap}>
      <div style={S.gridBg} /><div style={S.glowOrb} />
      <div style={{ ...S.mc, maxWidth:560 }}>
        <div style={{ fontSize:56, marginBottom:8 }}>{roundsWon > total / 2 ? "🏆" : "💥"}</div>
        <h1 style={{ ...S.title, fontSize:36, color: roundsWon > total / 2 ? "#5ee4bc" : "#ff453a" }}>
          {roundsWon > total / 2 ? "VICTORY" : "DEFEAT"}
        </h1>
        <p style={{ color:"rgba(255,255,255,0.25)", fontSize:12, marginTop:6 }}>{roundsWon} of {total} rounds won</p>
        <div style={S.endGrid}>
          {[["WPM", wpm], ["Accuracy", `${totalChars > 0 ? Math.round(((totalChars - totalErrors) / totalChars) * 100) : 100}%`], ["Score", score], ["Grade", `${grade} · ${gradeLabel}`]].map(([l, v], i) => (
            <div key={i} style={S.endCell}>
              <span style={S.endLabel}>{l}</span>
              <span style={{ ...S.endVal, color: i === 3 ? "#ffd60a" : "#fff" }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ width:"100%", height:300, marginTop:20 }}><Arch size="small" /></div>
        <div style={{ display:"flex", gap:12, justifyContent:"center", marginTop:20 }}>
          <button onClick={startGame} style={S.pb}>RACE AGAIN →</button>
          <button onClick={() => setScreen("menu")} style={{ ...S.pb, background:"rgba(255,255,255,0.03)", boxShadow:"none", color:"rgba(255,255,255,0.35)" }}>MENU</button>
        </div>
      </div>
      <style>{animations}</style>
    </div>
  );
}

const animations = `
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0.3}}
@keyframes pulseRing{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(1.3)}}
@keyframes pulseGlow{0%,100%{box-shadow:0 0 12px rgba(94,228,188,0.3)}50%{box-shadow:0 0 24px rgba(94,228,188,0.6)}}
@keyframes countPulse{from{transform:scale(0.5);opacity:0}50%{transform:scale(1.2);opacity:1}to{transform:scale(1);opacity:1}}
`;

const S = {
  wrap:{minHeight:"100vh",background:"#050505",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'SF Pro Display','Helvetica Neue',-apple-system,sans-serif",color:"#fff",padding:24,position:"relative",overflow:"hidden"},
  gridBg:{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(94,228,188,0.02) 1px, transparent 1px)",backgroundSize:"24px 24px",pointerEvents:"none"},
  glowOrb:{position:"absolute",width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(94,228,188,.06) 0%,transparent 60%)",top:"15%",left:"55%",transform:"translate(-50%,-50%)",pointerEvents:"none"},
  mc:{maxWidth:500,width:"100%",textAlign:"center",position:"relative",zIndex:1},
  logoDiamond:{fontSize:28,color:"#5ee4bc",marginBottom:16,animation:"bob 3s ease-in-out infinite"},
  title:{fontSize:48,fontWeight:800,letterSpacing:16,margin:0,color:"#5ee4bc"},
  sub:{fontSize:13,fontWeight:300,letterSpacing:12,color:"rgba(255,255,255,.2)",margin:"4px 0 0"},
  tag:{fontSize:12,color:"rgba(255,255,255,.15)",marginTop:20,letterSpacing:1},
  dl:{fontSize:8,letterSpacing:4,color:"rgba(255,255,255,.15)",marginBottom:14,textTransform:"uppercase"},
  dr:{display:"flex",gap:10,justifyContent:"center"},
  dc:{background:"rgba(255,255,255,.01)",border:"2px solid rgba(255,255,255,.04)",borderRadius:14,padding:"18px 16px",cursor:"pointer",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center",gap:2,flex:1,transition:"all .3s"},
  pb:{background:"rgba(94,228,188,.08)",color:"#5ee4bc",border:"1px solid rgba(94,228,188,.18)",borderRadius:10,padding:"13px 36px",fontSize:13,fontWeight:700,cursor:"pointer",letterSpacing:3,boxShadow:"0 4px 24px rgba(94,228,188,.06)",display:"inline-flex",alignItems:"center",transition:"all .2s"},
  rb:{marginTop:36,padding:"16px 20px",background:"rgba(255,255,255,.01)",borderRadius:14,border:"1px solid rgba(255,255,255,.03)",textAlign:"left"},
  rh:{fontSize:8,letterSpacing:3,color:"rgba(255,255,255,.15)",marginBottom:8,marginTop:0,textTransform:"uppercase"},
  rt:{fontSize:12,color:"rgba(255,255,255,.25)",lineHeight:1.9,margin:0},

  gw:{height:"100vh",background:"#050505",fontFamily:"'SF Pro Display','Helvetica Neue',-apple-system,sans-serif",color:"#fff",display:"flex",flexDirection:"column",overflow:"hidden",cursor:"text"},
  hud:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 20px",borderBottom:"1px solid rgba(255,255,255,.03)",background:"rgba(5,5,5,.8)",backdropFilter:"blur(16px)",flexShrink:0,zIndex:5},
  hl:{display:"flex",alignItems:"center",gap:12},
  hr:{display:"flex",alignItems:"center",gap:10},
  hudRoundBadge:{width:36,height:36,borderRadius:10,background:"rgba(94,228,188,.06)",border:"1px solid rgba(94,228,188,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:"#5ee4bc"},
  hudName:{fontSize:14,fontWeight:700,color:"#fff",letterSpacing:0.5},
  hudScore:{fontSize:18,fontWeight:800,color:"#5ee4bc",fontVariantNumeric:"tabular-nums"},
  hudCombo:{fontSize:10,fontWeight:700,color:"#ffd60a",background:"rgba(255,214,10,.08)",borderRadius:6,padding:"3px 10px",letterSpacing:1.5},

  mainRow:{flex:1,display:"flex",overflow:"hidden"},

  archCol:{width:"42%",flexShrink:0,borderRight:"1px solid rgba(255,255,255,.03)",display:"flex",flexDirection:"column",padding:"12px 14px"},
  archHeader:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8},
  archLabel:{fontSize:8,letterSpacing:3,color:"rgba(255,255,255,.1)",textTransform:"uppercase"},
  archCount:{fontSize:10,color:"rgba(94,228,188,.4)",fontWeight:700},
  archBox:{flex:1,minHeight:0},

  raceCol:{flex:1,display:"flex",flexDirection:"column",padding:"16px 28px",position:"relative"},
  trackSection:{marginBottom:16,paddingBottom:16,borderBottom:"1px solid rgba(255,255,255,.03)"},
  trackRow:{display:"flex",alignItems:"center",gap:12,marginBottom:10},
  trackMeta:{display:"flex",alignItems:"center",gap:6,width:120,flexShrink:0},
  trackName:{fontSize:12,fontWeight:600,color:"rgba(255,255,255,.4)"},
  trackBar:{flex:1,height:8,background:"rgba(255,255,255,.03)",borderRadius:4,overflow:"hidden"},
  trackFill:{height:"100%",borderRadius:4,transition:"width 0.3s ease"},
  trackPct:{fontSize:12,fontWeight:800,color:"rgba(255,255,255,.25)",width:40,textAlign:"right",fontVariantNumeric:"tabular-nums"},

  typeWrap:{flex:1,display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",position:"relative"},
  typeText:{fontSize:22,lineHeight:2.2,textAlign:"center",fontWeight:500,letterSpacing:0.8,maxWidth:580,fontFamily:"'SF Mono','Fira Code','Cascadia Code',monospace"},
  typeStats:{display:"flex",gap:12,marginTop:28},
  statPill:{display:"flex",flexDirection:"column",alignItems:"center",background:"rgba(255,255,255,.02)",borderRadius:8,padding:"8px 16px",border:"1px solid rgba(255,255,255,.03)"},
  statLabel:{fontSize:8,letterSpacing:2,color:"rgba(255,255,255,.12)",textTransform:"uppercase"},
  statVal:{fontSize:18,fontWeight:800,color:"rgba(255,255,255,.5)",fontVariantNumeric:"tabular-nums",marginTop:2},

  countdownWrap:{display:"flex",alignItems:"center",justifyContent:"center"},
  countdownNum:{fontSize:64,fontWeight:800,color:"#5ee4bc",opacity:0.3,animation:"countPulse 0.7s ease-out"},

  resultWrap:{display:"flex",flexDirection:"column",alignItems:"center",gap:12,animation:"fadeIn 0.3s ease"},
  resultBadge:{border:"1px solid",borderRadius:10,padding:"10px 24px"},
  resultRow:{display:"flex",gap:20,fontSize:13,fontWeight:600,color:"rgba(255,255,255,.3)"},
  resultStat:{fontVariantNumeric:"tabular-nums"},
  resultDesc:{fontSize:11,color:"rgba(255,255,255,.15)",lineHeight:1.6,textAlign:"center",maxWidth:400},

  endGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,margin:"24px 0",textAlign:"left"},
  endCell:{background:"rgba(255,255,255,.015)",borderRadius:12,padding:16,display:"flex",flexDirection:"column",gap:4,border:"1px solid rgba(255,255,255,.03)"},
  endLabel:{fontSize:8,color:"rgba(255,255,255,.15)",letterSpacing:2,textTransform:"uppercase"},
  endVal:{fontSize:24,fontWeight:800},
};
