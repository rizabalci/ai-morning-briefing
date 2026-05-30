import { useState, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════
   AI MORNING BRIEFING — CLEAN REBUILD
   Lite mode default (2 searches, less API)
   ═══════════════════════════════════════════ */

const CAT = {
  all:{l:"All",i:"🌐",c:"#C45D3E"}, business:{l:"Business",i:"🏢",c:"#2E7D6F"},
  consumer:{l:"Consumer",i:"📱",c:"#5B6ABF"}, regulation:{l:"Policy",i:"⚖️",c:"#8B6914"},
  research:{l:"Research",i:"🔬",c:"#7B4BAF"}, ecommerce:{l:"E-commerce",i:"🛒",c:"#D4782F"},
  safety:{l:"Safety",i:"🛡️",c:"#B54949"}, tools:{l:"Tools",i:"⚙️",c:"#4A8FB5"},
};
const IMP = {
  career:{i:"💼",l:"Career"}, money:{i:"💰",l:"Finances"}, health:{i:"🏥",l:"Health"},
  privacy:{i:"🔒",l:"Privacy"}, daily:{i:"🏠",l:"Daily Life"}, ecommerce:{i:"🛒",l:"E-commerce Biz"},
  amazon:{i:"📦",l:"Amazon/Marketplaces"}, skills:{i:"📚",l:"Skills"},
  creative:{i:"🎨",l:"Creativity"}, society:{i:"🌍",l:"Big Picture"},
};
const URG = {
  breaking:{l:"BREAKING",c:"#D32F2F",b:"#FDECEA",db:"#3D1515"},
  high:{l:"HIGH IMPACT",c:"#E65100",b:"#FFF3E0",db:"#3D2A10"},
  medium:{l:"NOTABLE",c:"#2E7D6F",b:"#E8F5E9",db:"#15302A"},
  low:{l:"FYI",c:"#5B6ABF",b:"#EDE7F6",db:"#1A1A30"},
};
const SENT = { positive:{i:"🟢",l:"Positive"}, negative:{i:"🔴",l:"Concerning"}, neutral:{i:"🟡",l:"Neutral"}, mixed:{i:"🟠",l:"Mixed"} };

const greetTime = () => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };

const SYSTEM = `You are an AI news analyst writing a 5-minute morning briefing. Reader: Riza — E-commerce Manager, managing 30M EUR GMV, 25+ European marketplaces (Amazon Vendor/Seller Central, Kaufland, Otto, Cdiscount), runs Amazon consulting business, Vienna Austria.

RULES: Plain conversational English. NO jargon (explain tech terms). Be specific about real-world impact. 3-4 sentence summaries. Include sources.

Respond ONLY with valid JSON (no markdown, no backticks):
{
  "greeting":"Warm greeting",
  "headline":"Punchy sentence on biggest AI theme",
  "market_pulse":"1-2 sentences on AI market trends",
  "impact_score":7,
  "impact_score_reason":"1 sentence (1-10 scale)",
  "stories":[{"title":"Plain headline","summary":"3-4 sentences","category":"business|consumer|regulation|research|ecommerce|safety|tools","impact_area":"career|money|health|privacy|daily|ecommerce|amazon|skills|creative|society","urgency":"breaking|high|medium|low","sentiment":"positive|negative|neutral|mixed","why_it_matters":"2-3 sentences","action_item":"Concrete action","source":"Source","related_topics":["t1","t2"]}],
  "ecommerce_spotlight":{"title":"...","detail":"3-4 sentences","opportunity":"Specific opportunity"},
  "quick_takes":[{"text":"1-liner","category":"..."}],
  "tool_of_the_day":{"name":"...","what_it_does":"1 sentence","who_its_for":"...","pricing":"Free/Paid"},
  "trending_themes":["t1","t2","t3"],
  "bottom_line":"2-3 sentence takeaway",
  "look_ahead":"1-2 sentences"
}`;

/* Storage - fully optional, app works without it */
const KV = {
  async g(k, f) { try { if (!window.storage) return f; const r = await window.storage.get(k); return r ? JSON.parse(r.value) : f; } catch { return f; } },
  async s(k, v) { try { if (window.storage) await window.storage.set(k, JSON.stringify(v)); } catch {} },
};

export default function App() {
  const [briefing, setBriefing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState("");
  const [tab, setTab] = useState("briefing");
  const [cat, setCat] = useState("all");
  const [expanded, setExpanded] = useState(new Set());
  const [search, setSearch] = useState("");
  const [dark, setDark] = useState(false);
  const [viewMode, setViewMode] = useState("compact");
  const [sortBy, setSortBy] = useState("default");
  const [fontSize, setFontSize] = useState(14);
  const [mode, setModeState] = useState("lite");
  const [bookmarks, setBookmarks] = useState([]);
  const [topics, setTopics] = useState(["Amazon automation", "European marketplaces", "AI pricing tools"]);
  const [newTopic, setNewTopic] = useState("");
  const [history, setHistory] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [audioIdx, setAudioIdx] = useState(-1);
  const [askQ, setAskQ] = useState("");
  const [askCtx, setAskCtx] = useState(null);
  const [askAns, setAskAns] = useState("");
  const [askLoad, setAskLoad] = useState(false);
  const [askHist, setAskHist] = useState([]);
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setBookmarks(await KV.g("bm5", []));
        setDark(await KV.g("dk5", false));
        setTopics(await KV.g("tp5", ["Amazon automation", "European marketplaces", "AI pricing tools"]));
        setViewMode(await KV.g("vm5", "compact"));
        setHistory(await KV.g("hi5", []));
        setFontSize(await KV.g("fs5", 14));
        setModeState(await KV.g("md5", "lite"));
      } catch {}
    })();
  }, []);

  const T = dark ? DK : LT;
  const F = fontSize;
  const show = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const setMode = async (m) => { setModeState(m); await KV.s("md5", m); };

  const togExp = (i) => setExpanded(p => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n; });

  const togBM = async (story) => {
    const has = bookmarks.find(b => b.title === story.title);
    const upd = has ? bookmarks.filter(b => b.title !== story.title) : [...bookmarks, { ...story, savedAt: new Date().toISOString() }];
    setBookmarks(upd); await KV.s("bm5", upd.slice(0, 100));
    show(has ? "Removed" : "Saved");
  };

  const stopAudio = () => { try { speechSynthesis.cancel(); } catch {} setPlaying(false); setAudioIdx(-1); };
  const playAll = () => {
    if (playing) return stopAudio();
    if (!briefing || !window.speechSynthesis) return;
    const stories = getFiltered();
    let idx = 0; setPlaying(true);
    const next = () => {
      if (idx >= stories.length) { stopAudio(); return; }
      setAudioIdx(idx);
      const u = new SpeechSynthesisUtterance(stories[idx].title + ". " + stories[idx].summary + ". Why it matters: " + stories[idx].why_it_matters);
      u.rate = 0.93; u.onend = () => { idx++; next(); }; u.onerror = () => { idx++; next(); };
      speechSynthesis.speak(u);
    };
    const intro = new SpeechSynthesisUtterance(briefing.greeting + ". " + briefing.headline);
    intro.rate = 0.93; intro.onend = next; speechSynthesis.speak(intro);
  };

  const askAI = async () => {
    if (!askQ.trim()) return;
    setAskLoad(true); setAskAns("");
    const ctx = askCtx ? ("Story: " + askCtx.title + ". " + askCtx.summary) : ("Today: " + (briefing && briefing.headline ? briefing.headline : ""));
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 800,
          system: "Answer in plain non-technical English. 3-5 sentences. Focus on e-commerce professionals.",
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          messages: [{ role: "user", content: ctx + "\n\nQuestion: " + askQ }] }),
      });
      const data = await r.json();
      if (data.error) throw new Error(data.error.message);
      if (data.type === "exceeded_limit") throw new Error("rate_limit");
      const ans = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
      setAskAns(ans);
      setAskHist(p => [...p, { q: askQ, a: ans, story: (askCtx && askCtx.title) ? askCtx.title : "General" }].slice(-15));
    } catch (e) {
      const msg = (e.message || "").toLowerCase();
      setAskAns(msg.includes("limit") || msg.includes("exceeded") ? "Rate limit hit. Wait a minute and try again." : "Could not get answer: " + (e.message || ""));
    } finally { setAskLoad(false); }
  };

  const shareBriefing = async () => {
    if (!briefing) return;
    const text = "AI Morning Briefing - " + new Date().toLocaleDateString() + "\n\n" + briefing.headline + "\n\n" +
      (briefing.stories || []).map((s, i) => (i + 1) + ". " + s.title + "\n   " + s.summary + "\n   " + s.why_it_matters + "\n").join("\n") +
      "\nBottom line: " + briefing.bottom_line;
    if (navigator.share) { try { await navigator.share({ title: "AI Briefing", text }); show("Shared!"); return; } catch {} }
    try { await navigator.clipboard.writeText(text); show("Copied!"); } catch { show("Could not copy"); }
  };

  const getFiltered = useCallback(() => {
    let s = (briefing && briefing.stories) ? briefing.stories : [];
    if (cat !== "all") s = s.filter(x => x.category === cat);
    if (search.trim()) { const q = search.toLowerCase(); s = s.filter(x => x.title.toLowerCase().includes(q) || x.summary.toLowerCase().includes(q)); }
    if (sortBy === "urgency") { const o = { breaking: 0, high: 1, medium: 2, low: 3 }; s = [...s].sort((a, b) => (o[a.urgency] || 3) - (o[b.urgency] || 3)); }
    else if (sortBy === "sentiment") { const o = { negative: 0, mixed: 1, neutral: 2, positive: 3 }; s = [...s].sort((a, b) => (o[a.sentiment] || 2) - (o[b.sentiment] || 2)); }
    return s;
  }, [briefing, cat, search, sortBy]);

  const fetchBriefing = async () => {
    setLoading(true); setError(null); setBriefing(null); setExpanded(new Set()); setTab("briefing"); stopAudio(); setSearch("");

    const isLite = mode === "lite";
    const msgs = isLite
      ? ["Scanning top AI news...", "Reading highlights...", "Checking e-commerce AI...", "Compiling briefing..."]
      : ["Scanning worldwide...", "50+ publications...", "E-commerce AI...", "Top stories...", "Research...", "Policy...", "Translating...", "Compiling..."];
    let mi = 0; setProgress(msgs[0]);
    const iv = setInterval(() => { mi = Math.min(mi + 1, msgs.length - 1); setProgress(msgs[mi]); }, isLite ? 3000 : 2800);

    const topicStr = topics.length ? "\nAlso search for: " + topics.join(", ") : "";
    const storyCount = isLite ? "5-6 stories and 3-4 quick takes" : "8-10 stories and 5-6 quick takes";
    const searchCount = isLite ? "Do 2 broad searches" : "Do 6+ distinct searches";
    const userMsg = isLite
      ? "Search for today's top AI news. " + searchCount + " covering: major AI launches, business impact, e-commerce/Amazon AI, regulation." + topicStr + "\n\nCompile JSON briefing with " + storyCount + "."
      : "Search today's most important AI news across ALL angles:\n1. AI product launches\n2. AI regulation\n3. AI business\n4. AI safety\n5. AI science\n6. AI consumer tools\n7. AI e-commerce\n8. AI investments\n9. AI open source\n10. AI hardware\n\n" + searchCount + "." + topicStr + "\n\nCompile full JSON briefing with " + storyCount + ".";

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: isLite ? 2048 : 4096, system: SYSTEM,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          messages: [{ role: "user", content: userMsg }],
        }),
      });
      clearInterval(iv);
      const data = await res.json();

      // Handle rate limit
      if (data.type === "exceeded_limit" || (data.error && (data.error.message || "").toLowerCase().includes("limit"))) {
        throw new Error("Rate limit reached. Wait a minute then try again. Tip: use Lite mode in Settings.");
      }
      if (data.error) throw new Error(data.error.message || "API error");

      const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("Could not parse response. Try again.");
      const parsed = JSON.parse(match[0]);
      setBriefing(parsed);

      const entry = { date: new Date().toISOString(), headline: parsed.headline, count: (parsed.stories || []).length, score: parsed.impact_score };
      const nh = [entry, ...history].slice(0, 30); setHistory(nh); await KV.s("hi5", nh);
    } catch (e) { clearInterval(iv); setError(e.message || "Something went wrong."); }
    finally { setLoading(false); setProgress(""); }
  };

  const filtered = getFiltered();
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.tx, fontFamily: "'Source Sans 3',system-ui,sans-serif", WebkitTapHighlightColor: "transparent" }}>

      {toast && <div style={{ position: "fixed", top: 50, left: "50%", transform: "translateX(-50%)", background: "#1A1A1A", color: "#FAF7F2", padding: "8px 18px", borderRadius: 20, fontSize: 13, fontWeight: 600, zIndex: 200, animation: "fu .3s ease" }}>{toast}</div>}

      {/* Top Bar */}
      <div style={{ position: "sticky", top: 0, zIndex: 10, padding: "6px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", background: T.bg + "EE", borderBottom: "1px solid " + T.bd, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
        <span style={{ fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 500, padding: "3px 8px", borderRadius: 10, background: T.pl, color: T.mt }}>{date}</span>
        <div style={{ display: "flex", alignItems: "center" }}>
          {briefing && <>
            <IB o={playAll} c={playing ? "#C45D3E" : T.mt}>{playing ? "⏸" : "🔊"}</IB>
            <IB o={shareBriefing} c={T.mt}>📋</IB>
            <IB o={() => setTab(tab === "ask" ? "briefing" : "ask")} c={tab === "ask" ? "#C45D3E" : T.mt}>💬</IB>
          </>}
          <IB o={() => setTab(tab === "bookmarks" ? "briefing" : "bookmarks")} c={tab === "bookmarks" ? "#C45D3E" : T.mt}>
            <span>🔖</span>{bookmarks.length > 0 && <span style={sty.dot}>{bookmarks.length}</span>}
          </IB>
          <IB o={() => setTab(tab === "settings" ? "briefing" : "settings")} c={tab === "settings" ? "#C45D3E" : T.mt}>⚙️</IB>
          <IB o={async () => { const d = !dark; setDark(d); await KV.s("dk5", d); }} c={T.mt}>{dark ? "☀️" : "🌙"}</IB>
        </div>
      </div>

      {/* Audio */}
      {playing && (
        <div style={{ position: "sticky", top: 40, zIndex: 9, padding: "7px 12px", background: dark ? "#2A2015" : "#FFF3E0", borderBottom: "1px solid " + (dark ? "#4A3520" : "#FFE082") }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, maxWidth: 680, margin: "0 auto" }}>
            <span style={{ animation: "pu 1s ease infinite" }}>🔊</span>
            <span style={{ fontSize: 12, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {audioIdx >= 0 && filtered[audioIdx] ? filtered[audioIdx].title : "Starting..."}
            </span>
            <button onClick={stopAudio} style={{ background: "#C45D3E", color: "#fff", border: "none", borderRadius: 14, padding: "4px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Stop</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ textAlign: "center", padding: "12px 12px 0" }}>
        <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(24px,5vw,40px)", fontWeight: 900, lineHeight: 1.1, marginBottom: 4 }}>
          <span style={{ color: "#C45D3E", fontStyle: "italic" }}>AI</span> Morning Briefing
        </h1>
        <p style={{ fontSize: 12.5, color: T.mt, maxWidth: 420, margin: "0 auto", lineHeight: 1.5 }}>Your 5-min plain-English AI digest</p>
        <div style={{ height: 2.5, background: T.tx, maxWidth: 680, margin: "12px auto 0" }} />
      </div>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "12px 10px" }}>

        {/* ─── BOOKMARKS ─── */}
        {tab === "bookmarks" && (
          <div style={{ animation: "fu .3s ease" }}>
            <SH T={T}>🔖 Saved ({bookmarks.length})</SH>
            {bookmarks.length === 0 ? <Mu T={T}>No saved stories yet. Tap ☆ on any story.</Mu> :
              bookmarks.map((b, i) => (
                <div key={i} style={{ ...sty.card, background: T.cd, border: "1px solid " + T.bd, display: "flex", gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: F - 1, fontWeight: 600 }}>{b.title}</div>
                    <p style={{ fontSize: F - 2, color: T.mt, marginTop: 3, lineHeight: 1.5 }}>{b.why_it_matters}</p>
                  </div>
                  <IB o={() => togBM(b)} c="#C45D3E">✕</IB>
                </div>
              ))}
            <BkBtn T={T} o={() => setTab("briefing")} />
          </div>
        )}

        {/* ─── ASK ─── */}
        {tab === "ask" && (
          <div style={{ animation: "fu .3s ease" }}>
            <SH T={T}>💬 Ask About Any Story</SH>
            {briefing && briefing.stories && (
              <div style={{ marginBottom: 10 }}>
                <Lbl T={T}>CONTEXT</Lbl>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  <Pill active={!askCtx} o={() => setAskCtx(null)} T={T}>🌐 General</Pill>
                  {briefing.stories.map((s, i) => <Pill key={i} active={askCtx && askCtx.title === s.title} o={() => setAskCtx(s)} T={T}>{s.title.slice(0, 25)}...</Pill>)}
                </div>
              </div>
            )}
            <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
              <input style={{ ...sty.inp, flex: 1, background: T.pl, color: T.tx, border: "1px solid " + T.bd }} placeholder="e.g., How will this affect Amazon sellers?"
                value={askQ} onChange={e => setAskQ(e.target.value)} onKeyDown={e => e.key === "Enter" && askAI()} />
              <button style={sty.addBtn} onClick={askAI} disabled={askLoad}>{askLoad ? "..." : "→"}</button>
            </div>
            {askLoad && <div style={{ textAlign: "center", padding: 16 }}><div style={sty.spin} /><p style={{ fontSize: 12, color: T.mt }}>Searching...</p></div>}
            {askAns && !askLoad && (
              <div style={{ ...sty.card, background: dark ? "#1A261A" : "#F0F8F0", border: "1px solid " + (dark ? "#2A4A2A" : "#C5E8C5") }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#2E7D6F", marginBottom: 5 }}>🤖 Answer</div>
                <p style={{ fontSize: F - 1, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{askAns}</p>
              </div>
            )}
            {askHist.length > 0 && <div style={{ marginTop: 14 }}>
              <Lbl T={T}>PREVIOUS</Lbl>
              {askHist.slice(-3).reverse().map((h, i) => (
                <div key={i} style={{ ...sty.card, background: T.cd, border: "1px solid " + T.bd, padding: "8px 12px" }}>
                  <div style={{ fontSize: 11, color: T.mt }}>Re: {h.story}</div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>Q: {h.q}</div>
                  <div style={{ fontSize: 11, color: T.mt, marginTop: 2 }}>A: {h.a.slice(0, 150)}...</div>
                </div>
              ))}
            </div>}
            <BkBtn T={T} o={() => setTab("briefing")} />
          </div>
        )}

        {/* ─── SETTINGS ─── */}
        {tab === "settings" && (
          <div style={{ animation: "fu .3s ease" }}>
            <SH T={T}>⚙️ Settings</SH>

            <SB T={T} label="BRIEFING MODE" sub="Lite uses fewer API calls — avoids rate limits">
              <div style={{ display: "flex", gap: 5 }}>
                <Pill active={mode === "lite"} o={() => setMode("lite")} T={T}>⚡ Lite (2 searches)</Pill>
                <Pill active={mode === "full"} o={() => setMode("full")} T={T}>📰 Full (6+ searches)</Pill>
              </div>
            </SB>

            <SB T={T} label="VIEW MODE">
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {[["full", "📖 Full"], ["compact", "📋 Compact"], ["headlines", "📝 Headlines"]].map(function(pair) {
                  return <Pill key={pair[0]} active={viewMode === pair[0]} o={async function() { setViewMode(pair[0]); await KV.s("vm5", pair[0]); }} T={T}>{pair[1]}</Pill>;
                })}
              </div>
            </SB>

            <SB T={T} label="FONT SIZE">
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Pill o={async function() { var n = Math.max(11, fontSize - 1); setFontSize(n); await KV.s("fs5", n); }} T={T}>A-</Pill>
                <span style={{ fontSize: 13, color: T.mt }}>{fontSize}px</span>
                <Pill o={async function() { var n = Math.min(20, fontSize + 1); setFontSize(n); await KV.s("fs5", n); }} T={T}>A+</Pill>
              </div>
            </SB>

            <SB T={T} label="WATCH TOPICS" sub="Gets priority in your briefing">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
                {topics.map(function(t, i) {
                  return (
                    <span key={i} style={{ ...sty.tag, background: T.pl, color: T.tx }}>{t}
                      <button style={{ background: "none", border: "none", color: "#C45D3E", fontWeight: 700, cursor: "pointer", fontSize: 12, marginLeft: 4 }}
                        onClick={async function() { var u = topics.filter(function(_, j) { return j !== i; }); setTopics(u); await KV.s("tp5", u); }}>✕</button>
                    </span>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 5 }}>
                <input style={{ ...sty.inp, flex: 1, background: T.pl, color: T.tx, border: "1px solid " + T.bd }} placeholder="Add topic..."
                  value={newTopic} onChange={function(e) { setNewTopic(e.target.value); }}
                  onKeyDown={async function(e) { if (e.key === "Enter" && newTopic.trim()) { var u = [...topics, newTopic.trim()]; setTopics(u); setNewTopic(""); await KV.s("tp5", u); } }} />
                <button style={sty.addBtn} onClick={async function() { if (newTopic.trim()) { var u = [...topics, newTopic.trim()]; setTopics(u); setNewTopic(""); await KV.s("tp5", u); } }}>+</button>
              </div>
            </SB>

            <SB T={T} label={"HISTORY (" + history.length + ")"}>
              {history.length === 0 ? <Mu T={T}>No past briefings yet</Mu> :
                history.slice(0, 8).map(function(h, i) {
                  return (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "1px solid " + T.bd, fontSize: 11.5 }}>
                      <span style={{ fontWeight: 600 }}>{new Date(h.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
                      <span style={{ color: T.mt, flex: 1, margin: "0 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.headline}</span>
                      {h.score && <span style={{ width: 18, height: 18, borderRadius: "50%", background: h.score >= 7 ? "#C45D3E" : h.score >= 4 ? "#FF9900" : "#2E7D6F", color: "#fff", fontSize: 9, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, marginLeft: 4 }}>{h.score}</span>}
                    </div>
                  );
                })
              }
            </SB>
            <BkBtn T={T} o={() => setTab("briefing")} />
          </div>
        )}

        {/* ─── BRIEFING TAB ─── */}
        {tab === "briefing" && (
          <div>
            {/* Welcome */}
            {!briefing && !loading && !error && (
              <div style={{ textAlign: "center", padding: "28px 6px", animation: "fu .5s ease" }}>
                <div style={{ fontSize: 42, marginBottom: 6 }}>☕</div>
                <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Good {greetTime()}, Riza</h2>
                <p style={{ fontSize: 13.5, lineHeight: 1.65, color: T.mt, maxWidth: 420, margin: "0 auto 16px" }}>
                  Scan 50+ sources, plain English, impact-scored, e-commerce focused.
                </p>
                <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 10 }}>
                  <Pill active={mode === "lite"} o={() => setMode("lite")} T={T}>⚡ Lite (faster)</Pill>
                  <Pill active={mode === "full"} o={() => setMode("full")} T={T}>📰 Full (deeper)</Pill>
                </div>
                <p style={{ fontSize: 11, color: T.mt, marginBottom: 16 }}>
                  {mode === "lite" ? "⚡ 2 searches, ~10s, fewer API calls" : "📰 6+ searches, ~25s, more stories"}
                </p>
                <button style={sty.mainBtn} onClick={fetchBriefing}>📰 Get Today's Briefing</button>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(90px,1fr))", gap: 6, marginTop: 20, maxWidth: 400, margin: "20px auto 0" }}>
                  {[["🔍","50+ Sources"],["🗣️","Plain English"],["📊","Impact Score"],["🛒","E-commerce"],
                    ["💬","Ask AI"],["🔊","Listen"],["🔖","Bookmarks"],["🌙","Dark Mode"]].map(function(pair, i) {
                    return <div key={i} style={{ background: T.cd, border: "1px solid " + T.bd, borderRadius: 6, padding: "8px 6px", textAlign: "center" }}>
                      <div style={{ fontSize: 16 }}>{pair[0]}</div>
                      <div style={{ fontSize: 9.5, fontWeight: 600, marginTop: 2 }}>{pair[1]}</div>
                    </div>;
                  })}
                </div>
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div style={{ textAlign: "center", padding: "40px 12px", animation: "fu .4s ease" }}>
                <div style={sty.spin} />
                <p style={{ fontSize: 13.5, color: T.mt, animation: "pu 2s ease infinite", marginBottom: 12 }}>{progress}</p>
                <div style={{ height: 3, background: T.bd, borderRadius: 4, maxWidth: 220, margin: "0 auto", overflow: "hidden" }}>
                  <div style={{ height: "100%", background: "#C45D3E", borderRadius: 4, animation: "fb 20s ease forwards" }} />
                </div>
                <p style={{ fontSize: 11, color: T.mt, marginTop: 10, opacity: 0.6 }}>
                  {mode === "lite" ? "~10-15 seconds" : "~20-30 seconds"}
                </p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={{ textAlign: "center", padding: "30px 12px", animation: "fu .4s ease" }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>⚠️</div>
                <p style={{ fontSize: F, color: "#B54949", marginBottom: 14, lineHeight: 1.6 }}>{error}</p>
                {mode !== "lite" && (
                  <button style={{ ...sty.outBtn, color: T.mt, border: "1.5px solid " + T.bd, marginBottom: 10, display: "block", marginLeft: "auto", marginRight: "auto" }}
                    onClick={function() { setMode("lite"); }}>⚡ Switch to Lite mode</button>
                )}
                <button style={sty.mainBtn} onClick={fetchBriefing}>Try Again</button>
              </div>
            )}

            {/* ═══ BRIEFING CONTENT ═══ */}
            {briefing && (
              <div style={{ animation: "fu .5s ease" }}>
                {/* Greeting */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                  <p style={{ fontSize: F - 1, fontStyle: "italic", fontFamily: "'Playfair Display',serif", color: T.mt }}>{briefing.greeting}</p>
                  <span style={{ fontSize: 11, background: T.pl, color: T.mt, padding: "2px 8px", borderRadius: 10 }}>{(briefing.stories || []).length} stories</span>
                </div>

                {/* Headline + Impact */}
                <div style={{ background: "#1A1A1A", color: "#FAF7F2", padding: "16px 18px", borderRadius: 4, marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 9, letterSpacing: 2, color: "#C45D3E", fontWeight: 700 }}>TODAY'S BIG PICTURE</span>
                    {briefing.impact_score != null && (
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 9, color: "#888", letterSpacing: 1 }}>IMPACT</span>
                        <div style={{ display: "flex", gap: 1.5 }}>
                          {Array.from({ length: 10 }).map(function(_, i) {
                            var clr = briefing.impact_score >= 8 ? "#C45D3E" : briefing.impact_score >= 5 ? "#FF9900" : "#2E7D6F";
                            return <div key={i} style={{ width: 6, height: 14, borderRadius: 1.5, background: i < briefing.impact_score ? clr : "#333" }} />;
                          })}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{briefing.impact_score}/10</span>
                      </div>
                    )}
                  </div>
                  <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(15px,3vw,20px)", fontWeight: 700, lineHeight: 1.3 }}>{briefing.headline}</h2>
                  {briefing.impact_score_reason && <p style={{ fontSize: 11, color: "#AAA", marginTop: 5 }}>{briefing.impact_score_reason}</p>}
                </div>

                {/* Market Pulse */}
                {briefing.market_pulse && (
                  <div style={{ display: "flex", gap: 8, padding: "9px 12px", background: T.cd, border: "1px solid " + T.bd, borderRadius: 4, marginBottom: 10 }}>
                    <span style={{ fontSize: 16 }}>📈</span>
                    <div>
                      <div style={{ fontSize: 8.5, letterSpacing: 1.5, color: T.mt, fontWeight: 700, marginBottom: 1 }}>MARKET PULSE</div>
                      <div style={{ fontSize: F - 2, lineHeight: 1.45 }}>{briefing.market_pulse}</div>
                    </div>
                  </div>
                )}

                {/* Trending */}
                {briefing.trending_themes && briefing.trending_themes.length > 0 && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 9, color: T.mt, fontWeight: 700, letterSpacing: 1.5 }}>TRENDING:</span>
                    {briefing.trending_themes.map(function(t, i) { return <span key={i} style={{ fontSize: 10.5, padding: "2px 8px", borderRadius: 10, background: T.pl, color: T.mt }}>#{t}</span>; })}
                  </div>
                )}

                {/* Search + Filter + Sort */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <input style={{ ...sty.inp, flex: 1, fontSize: F - 2, background: T.pl, color: T.tx, border: "1px solid " + T.bd }}
                      placeholder="🔎 Search..." value={search} onChange={function(e) { setSearch(e.target.value); }} />
                    <select value={sortBy} onChange={function(e) { setSortBy(e.target.value); }}
                      style={{ ...sty.inp, width: "auto", fontSize: 11, background: T.pl, color: T.tx, border: "1px solid " + T.bd, cursor: "pointer" }}>
                      <option value="default">Default</option>
                      <option value="urgency">Urgency</option>
                      <option value="sentiment">Sentiment</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 6 }}>
                    {Object.entries(CAT).map(function(entry) {
                      var k = entry[0], c = entry[1];
                      var cnt = k === "all" ? (briefing.stories || []).length : (briefing.stories || []).filter(function(s) { return s.category === k; }).length;
                      if (k !== "all" && !cnt) return null;
                      return <Pill key={k} active={cat === k} o={function() { setCat(k); }} T={T} color={cat === k ? c.c : undefined}>{c.i} {c.l} ({cnt})</Pill>;
                    })}
                  </div>
                  {viewMode !== "headlines" && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button style={{ ...sty.outBtn, color: T.mt, border: "1px solid " + T.bd, fontSize: 11 }}
                        onClick={function() { setExpanded(new Set((briefing.stories || []).map(function(_, i) { return i; }))); }}>Expand all</button>
                      <button style={{ ...sty.outBtn, color: T.mt, border: "1px solid " + T.bd, fontSize: 11 }}
                        onClick={function() { setExpanded(new Set()); }}>Collapse all</button>
                    </div>
                  )}
                </div>

                {/* Stories */}
                {filtered.length === 0 && <Mu T={T}>No stories match.</Mu>}

                {filtered.map(function(story, i) {
                  var imp = IMP[story.impact_area] || IMP.society;
                  var urg = URG[story.urgency] || URG.medium;
                  var sen = SENT[story.sentiment] || SENT.neutral;
                  var isExp = expanded.has(i) || viewMode === "full";
                  var isBM = bookmarks.some(function(b) { return b.title === story.title; });

                  if (viewMode === "headlines") {
                    return (
                      <div key={i} onClick={function() { togExp(i); }} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 4px", borderBottom: "1px solid " + T.bd, cursor: "pointer", minHeight: 44 }}>
                        <span style={{ width: 7, height: 7, borderRadius: "50%", background: urg.c, flexShrink: 0 }} />
                        <span style={{ fontSize: F, fontWeight: 600, flex: 1, lineHeight: 1.3 }}>{story.title}</span>
                        <span>{sen.i}</span><span>{imp.i}</span>
                        <IB o={function(e) { e.stopPropagation(); togBM(story); }} c={isBM ? "#C45D3E" : T.mt} sz={13}>{isBM ? "🔖" : "☆"}</IB>
                      </div>
                    );
                  }

                  return (
                    <div key={i} style={{ ...sty.card, background: T.cd, border: "1px solid " + (isExp && viewMode !== "full" ? "#C45D3E" : T.bd) }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ fontSize: 8, fontWeight: 800, letterSpacing: .8, padding: "2px 6px", borderRadius: 3, background: dark ? urg.db : urg.b, color: urg.c }}>{urg.l}</span>
                        <span style={{ fontSize: 10.5, fontWeight: 600, color: CAT[story.category] ? CAT[story.category].c : T.mt }}>{CAT[story.category] ? CAT[story.category].i : ""} {CAT[story.category] ? CAT[story.category].l : ""}</span>
                        <span style={{ fontSize: 10.5 }}>{sen.i}</span>
                        <div style={{ marginLeft: "auto", display: "flex", gap: 1 }}>
                          <IB o={function() { setAskCtx(story); setAskQ(""); setTab("ask"); }} c={T.mt} sz={13}>💬</IB>
                          <IB o={function() { togBM(story); }} c={isBM ? "#C45D3E" : T.mt} sz={13}>{isBM ? "🔖" : "☆"}</IB>
                        </div>
                      </div>
                      <h3 onClick={function() { togExp(i); }} style={{ fontFamily: "'Playfair Display',serif", fontSize: F + 1.5, fontWeight: 700, lineHeight: 1.3, cursor: "pointer", marginBottom: 3 }}>{story.title}</h3>
                      <p style={{ fontSize: F - 1, lineHeight: 1.6, color: T.mt }}>{story.summary}</p>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 9, fontSize: 10.5, background: T.pl, color: T.mt }}>{imp.i} {imp.l}</span>
                        {story.source && <span style={{ fontSize: 10.5, color: T.mt, fontStyle: "italic" }}>via {story.source}</span>}
                      </div>

                      {isExp && (
                        <div style={{ marginTop: 10, animation: "fu .25s ease" }}>
                          <div style={{ padding: "10px 12px", borderRadius: 4, background: dark ? "#2A2015" : "#FDF6F0", border: "1px solid " + (dark ? "#4A3520" : "#EBDDD0") }}>
                            <div style={{ fontSize: F - 2, fontWeight: 700, color: "#C45D3E", marginBottom: 3 }}>🎯 Why This Matters To You</div>
                            <p style={{ fontSize: F - 1, lineHeight: 1.6 }}>{story.why_it_matters}</p>
                          </div>
                          {story.action_item && (
                            <div style={{ padding: "8px 11px", borderRadius: 4, marginTop: 6, fontSize: F - 2, lineHeight: 1.5, background: dark ? "#15252A" : "#EFF8FF", border: "1px solid " + (dark ? "#1A3545" : "#C5DEF0") }}>
                              <span style={{ fontWeight: 700, color: "#4A8FB5" }}>⚡ Action: </span>{story.action_item}
                            </div>
                          )}
                          {story.related_topics && story.related_topics.length > 0 && (
                            <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: 6 }}>
                              {story.related_topics.map(function(t, j) { return <span key={j} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 8, background: T.pl, color: T.mt }}>#{t}</span>; })}
                            </div>
                          )}
                        </div>
                      )}
                      {!isExp && viewMode === "compact" && (
                        <div onClick={function() { togExp(i); }} style={{ fontSize: 11, color: T.mt, marginTop: 5, fontStyle: "italic", cursor: "pointer" }}>tap for impact and action →</div>
                      )}
                    </div>
                  );
                })}

                {/* E-commerce Spotlight */}
                {briefing.ecommerce_spotlight && (
                  <div style={{ border: "2px solid #FF9900", borderRadius: 6, padding: "14px 16px", margin: "12px 0", background: T.cd }}>
                    <span style={{ fontSize: 9, letterSpacing: 2, fontWeight: 700, color: "#FF9900" }}>🛒 E-COMMERCE SPOTLIGHT</span>
                    <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: F + 1, fontWeight: 700, margin: "6px 0 4px" }}>{briefing.ecommerce_spotlight.title}</h3>
                    <p style={{ fontSize: F - 1, lineHeight: 1.6, color: T.mt, marginBottom: 8 }}>{briefing.ecommerce_spotlight.detail}</p>
                    <div style={{ padding: "8px 11px", borderRadius: 4, background: dark ? "#2A2500" : "#FFF8E1", border: "1px solid " + (dark ? "#4A4200" : "#FFE082"), fontSize: F - 2, lineHeight: 1.5 }}>
                      <span style={{ fontWeight: 700, color: "#FF9900" }}>💡 </span>{briefing.ecommerce_spotlight.opportunity}
                    </div>
                  </div>
                )}

                {/* Quick Takes */}
                {briefing.quick_takes && briefing.quick_takes.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <Lbl T={T}>⚡ QUICK TAKES</Lbl>
                    <div style={{ background: T.cd, border: "1px solid " + T.bd, borderRadius: 4, padding: "2px 12px" }}>
                      {briefing.quick_takes.map(function(qt, i) {
                        return (
                          <div key={i} style={{ display: "flex", gap: 6, fontSize: F - 1.5, lineHeight: 1.55, padding: "7px 0", borderBottom: i < briefing.quick_takes.length - 1 ? "1px solid " + T.bd : "none" }}>
                            <span style={{ color: CAT[qt.category] ? CAT[qt.category].c : "#C45D3E", fontWeight: 700, flexShrink: 0 }}>{CAT[qt.category] ? CAT[qt.category].i : "→"}</span>
                            <span>{qt.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tool of Day */}
                {briefing.tool_of_the_day && (
                  <div style={{ ...sty.card, background: T.cd, border: "1px solid " + T.bd }}>
                    <span style={{ fontSize: 9, letterSpacing: 2, fontWeight: 700, color: "#4A8FB5" }}>🧰 TOOL OF THE DAY</span>
                    <h4 style={{ fontSize: F + 1, fontWeight: 700, margin: "6px 0 3px" }}>{briefing.tool_of_the_day.name}</h4>
                    <p style={{ fontSize: F - 2, color: T.mt, lineHeight: 1.5 }}>{briefing.tool_of_the_day.what_it_does}</p>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                      <span style={{ fontSize: 10.5, padding: "2px 7px", borderRadius: 9, background: T.pl, color: T.mt }}>👤 {briefing.tool_of_the_day.who_its_for}</span>
                      <span style={{ fontSize: 10.5, padding: "2px 7px", borderRadius: 9, background: T.pl, color: T.mt }}>💵 {briefing.tool_of_the_day.pricing}</span>
                    </div>
                  </div>
                )}

                {/* Bottom Line */}
                {briefing.bottom_line && (
                  <div style={{ background: "#1A1A1A", color: "#FAF7F2", padding: "16px 18px", borderRadius: 4, marginBottom: 8 }}>
                    <div style={{ fontSize: 9, letterSpacing: 2.5, fontWeight: 700, color: "#C45D3E", marginBottom: 6 }}>THE BOTTOM LINE</div>
                    <p style={{ fontFamily: "'Playfair Display',serif", fontSize: F + 1, lineHeight: 1.6, fontStyle: "italic" }}>{briefing.bottom_line}</p>
                  </div>
                )}

                {/* Look Ahead */}
                {briefing.look_ahead && (
                  <div style={{ background: T.cd, border: "1px solid " + T.bd, borderRadius: 4, padding: "9px 12px", fontSize: F - 2, lineHeight: 1.6, marginBottom: 12 }}>
                    <span style={{ fontWeight: 700 }}>👀 Look Ahead: </span><span style={{ color: T.mt }}>{briefing.look_ahead}</span>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", padding: "8px 0" }}>
                  <button style={{ ...sty.outBtn, color: T.mt, border: "1.5px solid " + T.bd }} onClick={fetchBriefing}>🔄 Refresh ({mode})</button>
                  <button style={{ ...sty.outBtn, color: T.mt, border: "1.5px solid " + T.bd }} onClick={shareBriefing}>📋 Share</button>
                  <button style={{ ...sty.outBtn, color: T.mt, border: "1.5px solid " + T.bd }} onClick={function() { setTab("ask"); }}>💬 Ask AI</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", padding: "10px", borderTop: "1px solid " + T.bd }}>
        <p style={{ fontSize: 10, color: T.mt }}>Powered by Claude AI</p>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=Source+Sans+3:wght@300;400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fb{0%{width:5%}40%{width:40%}80%{width:75%}100%{width:95%}}
        @keyframes fu{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pu{0%,100%{opacity:1}50%{opacity:.6}}
        button:hover{opacity:.85}
        select{-webkit-appearance:none;appearance:none}
        input::placeholder{opacity:.5}
      `}</style>
    </div>
  );
}

/* Components */
function IB(props) {
  var sz = props.sz || 15;
  return <button onClick={props.o} style={{ background: "none", border: "none", fontSize: sz, color: props.c, cursor: "pointer", padding: "5px 6px", borderRadius: 6, position: "relative", display: "inline-flex", alignItems: "center", minWidth: 32, minHeight: 32, justifyContent: "center" }}>{props.children}</button>;
}
function SH(props) { return <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: 17, fontWeight: 700, marginBottom: 10, paddingBottom: 6, borderBottom: "2px solid " + props.T.bd }}>{props.children}</h2>; }
function Mu(props) { return <p style={{ fontSize: 13, color: props.T.mt, textAlign: "center", padding: 16 }}>{props.children}</p>; }
function BkBtn(props) { return <button onClick={props.o} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: props.T.mt, padding: "10px 0", fontWeight: 500 }}>← Back</button>; }
function Lbl(props) { return <div style={{ fontSize: 9, letterSpacing: 2, fontWeight: 700, textTransform: "uppercase", color: props.T.mt, marginBottom: 5 }}>{props.children}</div>; }
function SB(props) {
  return <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 9, letterSpacing: 2, fontWeight: 700, textTransform: "uppercase", color: props.T.mt, marginBottom: props.sub ? 2 : 6 }}>{props.label}</div>
    {props.sub && <p style={{ fontSize: 11, color: props.T.mt, marginBottom: 6 }}>{props.sub}</p>}
    {props.children}
  </div>;
}
function Pill(props) {
  return <button onClick={props.o} style={{ whiteSpace: "nowrap", padding: "4px 10px", borderRadius: 14, fontSize: 11, fontWeight: 600, cursor: "pointer", border: "none", background: props.active ? (props.color || "#C45D3E") : props.T.pl, color: props.active ? "#fff" : props.T.mt }}>{props.children}</button>;
}

/* Themes */
var LT = { bg: "#FAF7F2", tx: "#1A1A1A", mt: "#6B6156", cd: "#fff", bd: "#E8E2D9", pl: "#EDE8DF" };
var DK = { bg: "#131210", tx: "#E8E2D9", mt: "#8B7E6A", cd: "#1D1A16", bd: "#2D2923", pl: "#242018" };

/* Styles */
var sty = {
  card: { borderRadius: 6, padding: "13px 15px", marginBottom: 9 },
  dot: { position: "absolute", top: 0, right: 0, width: 14, height: 14, borderRadius: "50%", background: "#C45D3E", color: "#fff", fontSize: 8.5, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 },
  tag: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 11, fontSize: 12 },
  inp: { padding: "8px 10px", borderRadius: 6, fontSize: 13, outline: "none" },
  addBtn: { background: "#C45D3E", color: "#fff", border: "none", width: 34, height: 34, borderRadius: 6, fontSize: 16, cursor: "pointer", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  mainBtn: { display: "inline-flex", alignItems: "center", gap: 8, background: "#1A1A1A", color: "#FAF7F2", border: "none", padding: "13px 28px", fontSize: 15, fontFamily: "'Source Sans 3',sans-serif", fontWeight: 600, borderRadius: 50, cursor: "pointer" },
  outBtn: { background: "transparent", padding: "6px 14px", fontSize: 12, borderRadius: 50, cursor: "pointer", fontWeight: 500, fontFamily: "'Source Sans 3',sans-serif" },
  spin: { width: 28, height: 28, border: "3px solid #E8E2D9", borderTopColor: "#C45D3E", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto 12px" },
};
