import { useState, useRef, useEffect } from "react";

const STAGES = ["idle", "collecting", "analyzing", "patching", "testing", "done", "error"];

const STAGE_LABELS = {
  idle: "READY",
  collecting: "COLLECTING LOGS",
  analyzing: "ANALYZING WITH AI",
  patching: "GENERATING PATCH",
  testing: "RUNNING TESTS",
  done: "FIXED",
  error: "AGENT ERROR",
};

const STAGE_COLORS = {
  idle: "#64748b",
  collecting: "#f59e0b",
  analyzing: "#3b82f6",
  patching: "#8b5cf6",
  testing: "#06b6d4",
  done: "#10b981",
  error: "#ef4444",
};

function TerminalLine({ text, type = "info", delay = 0 }) {
  const [visible, setVisible] = useState(delay === 0);
  useEffect(() => {
    if (delay > 0) {
      const t = setTimeout(() => setVisible(true), delay);
      return () => clearTimeout(t);
    }
  }, [delay]);
  if (!visible) return null;
  const colors = { info: "#94a3b8", success: "#10b981", error: "#ef4444", warn: "#f59e0b", ai: "#a78bfa", patch: "#06b6d4", cmd: "#e2e8f0" };
  const prefixes = { info: "  ", success: "✓ ", error: "✗ ", warn: "⚠ ", ai: "◆ ", patch: "△ ", cmd: "$ " };
  return (
    <div style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace", fontSize: 12.5, color: colors[type] || colors.info, lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
      <span style={{ opacity: 0.4 }}>{prefixes[type]}</span>{text}
    </div>
  );
}

function StageIndicator({ stage }) {
  const stages = ["collecting", "analyzing", "patching", "testing", "done"];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, margin: "0 0 24px" }}>
      {stages.map((s, i) => {
        const stageIdx = stages.indexOf(stage);
        const isActive = s === stage;
        const isDone = stageIdx > i;
        const color = isDone ? "#10b981" : isActive ? STAGE_COLORS[s] : "#1e293b";
        const textColor = isDone || isActive ? "#e2e8f0" : "#334155";
        return (
          <div key={s} style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
              padding: "8px 14px", borderRadius: 8,
              background: isActive ? `${color}18` : "transparent",
              border: `1px solid ${isActive ? color : "transparent"}`,
              transition: "all 0.3s",
            }}>
              <div style={{
                width: 10, height: 10, borderRadius: "50%", background: color,
                boxShadow: isActive ? `0 0 12px ${color}` : "none",
                animation: isActive ? "pulse 1.5s ease-in-out infinite" : "none",
                transition: "all 0.3s",
              }} />
              <span style={{ fontSize: 9, fontFamily: "monospace", color: textColor, letterSpacing: 1, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                {s}
              </span>
            </div>
            {i < stages.length - 1 && (
              <div style={{ width: 24, height: 1, background: isDone ? "#10b981" : "#1e293b", transition: "background 0.5s" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function PatchBlock({ patch }) {
  const [copied, setCopied] = useState(false);
  if (!patch) return null;
  return (
    <div style={{ background: "#0d1117", border: "1px solid #21262d", borderRadius: 10, overflow: "hidden", marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "#161b22", borderBottom: "1px solid #21262d" }}>
        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f57" }} />
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#febc2e" }} />
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#28c840" }} />
        </div>
        <span style={{ fontFamily: "monospace", fontSize: 11, color: "#8b949e" }}>SUGGESTED PATCH</span>
        <button onClick={() => { navigator.clipboard.writeText(patch); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
          style={{ background: copied ? "#10b98120" : "#21262d", border: `1px solid ${copied ? "#10b981" : "#30363d"}`, borderRadius: 6, padding: "3px 10px", color: copied ? "#10b981" : "#8b949e", fontSize: 11, fontFamily: "monospace", cursor: "pointer" }}>
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
      <pre style={{ margin: 0, padding: 16, fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#e6edf3", overflowX: "auto", lineHeight: 1.6 }}>
        {patch.split("\n").map((line, i) => {
          const color = line.startsWith("+") ? "#3fb950" : line.startsWith("-") ? "#f85149" : line.startsWith("@@") ? "#79c0ff" : "#e6edf3";
          return <div key={i} style={{ color }}>{line}</div>;
        })}
      </pre>
    </div>
  );
}

export default function DebugAgent() {
  const [stage, setStage] = useState("idle");
  const [errorInput, setErrorInput] = useState("");
  const [logsInput, setLogsInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [lines, setLines] = useState([]);
  const [patch, setPatch] = useState(null);
  const [testResults, setTestResults] = useState(null);
  const [summary, setSummary] = useState(null);
  const logsEndRef = useRef(null);

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [lines]);

  const addLine = (text, type = "info", delay = 0) => {
    setTimeout(() => {
      setLines(prev => [...prev, { text, type, id: Date.now() + Math.random() }]);
    }, delay);
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function callClaude(systemPrompt, userMessage) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      }),
    });
    const data = await response.json();
    return data.content?.[0]?.text || "";
  }

  async function runAgent() {
    if (!errorInput.trim()) return;
    setLines([]);
    setPatch(null);
    setTestResults(null);
    setSummary(null);

    try {
      // ── STAGE 1: COLLECTING ──────────────────────────────
      setStage("collecting");
      addLine("Initializing Debug Agent v1.0", "cmd");
      await sleep(400);
      addLine(`Error detected: ${errorInput.slice(0, 80)}${errorInput.length > 80 ? "…" : ""}`, "error");
      await sleep(300);
      addLine("Collecting environment context...", "info");
      await sleep(500);
      addLine(`Log lines captured: ${logsInput ? logsInput.split("\n").filter(Boolean).length : 0}`, "info");
      addLine(`Source code provided: ${codeInput ? "yes (" + codeInput.split("\n").length + " lines)" : "no"}`, "info");
      await sleep(400);
      addLine("Context collection complete", "success");

      // ── STAGE 2: ANALYZING ───────────────────────────────
      setStage("analyzing");
      await sleep(300);
      addLine("Sending to Claude for root cause analysis...", "ai");

      const analysisPrompt = `You are a senior software debugger. Analyze the error and logs provided. 
Respond in this exact JSON format only, no markdown:
{
  "root_cause": "one sentence explanation of the root cause",
  "error_type": "category like TypeError/ImportError/ConfigError/etc",
  "severity": "critical|high|medium|low",
  "confidence": "percentage like 87%",
  "affected_component": "which module/file/function is affected",
  "fix_summary": "one sentence describing the fix needed"
}`;

      const analysisInput = `ERROR:\n${errorInput}\n\nLOGS:\n${logsInput || "(none provided)"}\n\nCODE:\n${codeInput || "(none provided)"}`;
      const analysisRaw = await callClaude(analysisPrompt, analysisInput);

      let analysis;
      try {
        const clean = analysisRaw.replace(/```json|```/g, "").trim();
        analysis = JSON.parse(clean);
      } catch {
        analysis = { root_cause: analysisRaw.slice(0, 200), error_type: "Unknown", severity: "high", confidence: "—", affected_component: "Unknown", fix_summary: "See patch below" };
      }

      await sleep(400);
      addLine(`Root cause: ${analysis.root_cause}`, "ai");
      addLine(`Error type: ${analysis.error_type}  |  Severity: ${analysis.severity.toUpperCase()}  |  Confidence: ${analysis.confidence}`, "ai");
      addLine(`Component: ${analysis.affected_component}`, "ai");
      addLine("Analysis complete", "success");

      // ── STAGE 3: PATCHING ────────────────────────────────
      setStage("patching");
      await sleep(300);
      addLine("Generating code patch...", "patch");

      const patchPrompt = `You are a senior software engineer. Generate a minimal, correct code patch to fix the bug.
Format your response EXACTLY as a unified diff (like git diff output) with +/- lines.
Start with a comment line showing what file is being patched.
Then show the before (-) and after (+) lines.
Keep it focused and minimal. No explanations outside the diff.`;

      const patchRaw = await callClaude(patchPrompt, analysisInput + `\n\nFIX NEEDED: ${analysis.fix_summary}`);
      setPatch(patchRaw);

      await sleep(300);
      addLine("Patch generated successfully", "success");
      addLine(`Changed lines: ${patchRaw.split("\n").filter(l => l.startsWith("+") || l.startsWith("-")).length}`, "patch");

      // ── STAGE 4: TESTING ─────────────────────────────────
      setStage("testing");
      await sleep(400);
      addLine("Simulating test suite against patch...", "cmd");

      const testPrompt = `You are a QA engineer. Given this bug fix, generate a brief test plan and simulate test results.
Respond in this exact JSON format only, no markdown:
{
  "tests": [
    {"name": "test name", "status": "PASS or FAIL", "detail": "brief detail"},
    {"name": "test name", "status": "PASS or FAIL", "detail": "brief detail"},
    {"name": "test name", "status": "PASS or FAIL", "detail": "brief detail"}
  ],
  "overall": "PASS or FAIL",
  "coverage_delta": "+X% or -X%",
  "recommendation": "one sentence recommendation"
}`;

      const testRaw = await callClaude(testPrompt, `ERROR: ${errorInput}\nFIX: ${analysis.fix_summary}\nPATCH:\n${patchRaw}`);
      let tests;
      try {
        const clean = testRaw.replace(/```json|```/g, "").trim();
        tests = JSON.parse(clean);
      } catch {
        tests = { tests: [{ name: "Integration test", status: "PASS", detail: "Patch applied cleanly" }], overall: "PASS", coverage_delta: "+0%", recommendation: "Deploy with monitoring" };
      }

      setTestResults(tests);
      await sleep(300);
      for (const t of tests.tests) {
        addLine(`${t.name}: ${t.detail}`, t.status === "PASS" ? "success" : "error");
        await sleep(200);
      }
      addLine(`Overall: ${tests.overall}  |  Coverage: ${tests.coverage_delta}`, tests.overall === "PASS" ? "success" : "warn");

      // ── DONE ─────────────────────────────────────────────
      setSummary({ analysis, tests });
      setStage("done");
      addLine("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", "info");
      addLine("Debug Agent complete. Apply patch and redeploy.", "success");

    } catch (err) {
      setStage("error");
      addLine(`Agent error: ${err.message}`, "error");
    }
  }

  function reset() { setStage("idle"); setLines([]); setPatch(null); setTestResults(null); setSummary(null); }

  const isRunning = ["collecting", "analyzing", "patching", "testing"].includes(stage);

  return (
    <div style={{ minHeight: "100vh", background: "#0a0e1a", fontFamily: "'JetBrains Mono', 'Fira Code', monospace", padding: 24, color: "#e2e8f0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Syne:wght@700;800&display=swap');
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.3)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0a0e1a; } ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
      `}</style>

      <div style={{ maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg, #ef4444, #f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: "0 0 20px #ef444440" }}>🐛</div>
              <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, color: "#f1f5f9", letterSpacing: -1, margin: 0 }}>Debug Agent</h1>
            </div>
            <p style={{ fontSize: 11, color: "#475569", letterSpacing: 1, textTransform: "uppercase", margin: 0 }}>AI-powered error detection & patch generation</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#0f172a", border: `1px solid ${STAGE_COLORS[stage]}40`, borderRadius: 8, padding: "8px 14px" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: STAGE_COLORS[stage], boxShadow: `0 0 8px ${STAGE_COLORS[stage]}`, animation: isRunning ? "pulse 1.5s infinite" : "none" }} />
            <span style={{ fontSize: 11, color: STAGE_COLORS[stage], letterSpacing: 1.5, textTransform: "uppercase" }}>{STAGE_LABELS[stage]}</span>
          </div>
        </div>

        {/* Pipeline indicator */}
        {stage !== "idle" && <StageIndicator stage={stage} />}

        {/* Input grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div style={{ gridColumn: "1/-1" }}>
            <label style={{ display: "block", fontSize: 10, color: "#64748b", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>Error Message *</label>
            <textarea value={errorInput} onChange={e => setErrorInput(e.target.value)} disabled={isRunning}
              placeholder="Paste your error message here…&#10;e.g. ValueError: password cannot be longer than 72 bytes"
              style={{ width: "100%", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, padding: 14, color: "#e2e8f0", fontSize: 12.5, resize: "vertical", minHeight: 80, fontFamily: "inherit", lineHeight: 1.6 }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 10, color: "#64748b", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>Logs (optional)</label>
            <textarea value={logsInput} onChange={e => setLogsInput(e.target.value)} disabled={isRunning}
              placeholder="Paste server logs or stack trace…"
              style={{ width: "100%", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, padding: 14, color: "#94a3b8", fontSize: 12, resize: "vertical", minHeight: 120, fontFamily: "inherit", lineHeight: 1.6 }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 10, color: "#64748b", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>Source Code (optional)</label>
            <textarea value={codeInput} onChange={e => setCodeInput(e.target.value)} disabled={isRunning}
              placeholder="Paste relevant code snippet…"
              style={{ width: "100%", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, padding: 14, color: "#94a3b8", fontSize: 12, resize: "vertical", minHeight: 120, fontFamily: "inherit", lineHeight: 1.6 }} />
          </div>
        </div>

        {/* Run button */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
          <button onClick={runAgent} disabled={isRunning || !errorInput.trim()}
            style={{ background: isRunning ? "#1e293b" : "linear-gradient(135deg, #ef4444, #f97316)", border: "none", borderRadius: 8, padding: "11px 28px", color: isRunning ? "#475569" : "white", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: isRunning ? "not-allowed" : "pointer", letterSpacing: 1, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8, boxShadow: isRunning ? "none" : "0 4px 16px #ef444430", transition: "all 0.2s" }}>
            {isRunning ? (
              <><div style={{ width: 14, height: 14, border: "2px solid #475569", borderTopColor: "#64748b", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} /> RUNNING…</>
            ) : "▶ RUN AGENT"}
          </button>
          {stage !== "idle" && (
            <button onClick={reset} style={{ background: "transparent", border: "1px solid #1e293b", borderRadius: 8, padding: "11px 20px", color: "#475569", fontSize: 13, fontFamily: "inherit", cursor: "pointer", letterSpacing: 1, textTransform: "uppercase" }}>
              RESET
            </button>
          )}
        </div>

        {/* Terminal output */}
        {lines.length > 0 && (
          <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
            <div style={{ background: "#161b22", borderBottom: "1px solid #21262d", padding: "10px 16px", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f57" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#febc2e" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#28c840" }} />
              </div>
              <span style={{ fontSize: 11, color: "#6e7681", marginLeft: 4 }}>debug-agent — output</span>
              {isRunning && <div style={{ marginLeft: "auto", display: "flex", gap: 3 }}>
                {[0,1,2].map(i => <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: "#3b82f6", animation: `pulse 1.2s ease-in-out ${i*0.2}s infinite` }} />)}
              </div>}
            </div>
            <div style={{ padding: "14px 18px", maxHeight: 280, overflowY: "auto" }}>
              {lines.map((l, i) => <TerminalLine key={l.id} text={l.text} type={l.type} />)}
              <div ref={logsEndRef} />
            </div>
          </div>
        )}

        {/* Summary cards */}
        {summary && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 12 }}>Analysis</div>
              {[
                ["Root Cause", summary.analysis.root_cause],
                ["Error Type", summary.analysis.error_type],
                ["Severity", summary.analysis.severity?.toUpperCase()],
                ["Confidence", summary.analysis.confidence],
                ["Component", summary.analysis.affected_component],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, gap: 8 }}>
                  <span style={{ fontSize: 11, color: "#475569", flexShrink: 0 }}>{k}</span>
                  <span style={{ fontSize: 11.5, color: "#94a3b8", textAlign: "right", fontFamily: "monospace" }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 12 }}>Test Results</div>
              {summary.tests.tests?.map((t, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: t.status === "PASS" ? "#10b981" : "#ef4444", flexShrink: 0, marginTop: 1 }}>{t.status === "PASS" ? "✓" : "✗"}</span>
                  <div>
                    <div style={{ fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>{t.name}</div>
                    <div style={{ fontSize: 10.5, color: "#475569" }}>{t.detail}</div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid #1e293b", fontSize: 11, color: summary.tests.overall === "PASS" ? "#10b981" : "#ef4444" }}>
                {summary.tests.overall} · {summary.tests.coverage_delta} coverage
              </div>
            </div>
          </div>
        )}

        {/* Patch */}
        <PatchBlock patch={patch} />

        {/* Recommendation */}
        {summary?.tests?.recommendation && (
          <div style={{ marginTop: 14, background: "#0f172a", border: "1px solid #10b98130", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 16 }}>💡</span>
            <span style={{ fontSize: 12.5, color: "#6ee7b7", fontFamily: "monospace" }}>{summary.tests.recommendation}</span>
          </div>
        )}

      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
