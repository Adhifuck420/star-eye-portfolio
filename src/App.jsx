import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import HeroSection from './components/HeroSection';
import AdhiFaceStage from './components/AdhiFaceStage';
import DinoLoader from './components/DinoLoader';

const ProjectCarousel = lazy(() => import('./components/ProjectCarousel'));
const AppShowcase = lazy(() => import('./components/AppShowcase'));

export default function App() {
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [loaderKey, setLoaderKey] = useState(0);
  const [logs, setLogs] = useState([
    { sender: 'STAR EYE', text: 'STAR EYE online. Ready for ADHI.' }
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const [voiceState, setVoiceState] = useState('STANDBY — READY FOR ADHI');
  const [listening, setListening] = useState(false);
  const [wakeWord, setWakeWord] = useState(false);
  const [sysInfo, setSysInfo] = useState(null);
  const [nodesList, setNodesList] = useState([
    { id: 'local', name: 'Primary Workstation (This PC)', online: true }
  ]);
  const [targetNode, setTargetNode] = useState('local');
  const [networkUrls, setNetworkUrls] = useState([]);
  const [checkMs, setCheckMs] = useState(10 * 60 * 1000);
  const [sessionToken, setSessionToken] = useState(
    () => localStorage.getItem('star_eye_token') || ''
  );

  const [modal, setModal] = useState({ open: false, mode: 'verify', title: '', desc: '' });
  const [modalInput, setModalInput] = useState('');
  const [modalStatus, setModalStatus] = useState('');
  const [capturedSig, setCapturedSig] = useState(null);

  const recognitionRef = useRef(null);
  const wakeRef = useRef(false);
  const chatEndRef = useRef(null);

  const addLog = (sender, text) => {
    setLogs((prev) => [...prev, { sender, text }]);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.pitch = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const apiPost = async (url, body) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify(body)
    });
    return { status: res.status, data: await res.json() };
  };

  const sendCommand = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    addLog('ADHI', trimmed);
    setCmdInput('');
    setVoiceState('PROCESSING COMMAND...');

    try {
      const { status, data } = await apiPost('/api/command', {
        command: trimmed,
        targetNode
      });
      if (status === 401 || status === 403) {
        openModal('verify', 'VOICE / IDENTITY REQUIRED', data.message || 'Verify ADHI identity.');
        setVoiceState('LOCKED — VERIFICATION REQUIRED');
        return;
      }
      addLog('STAR EYE', data.reply || 'Done.');
      speak(data.reply || 'Done.');
      setVoiceState('STANDBY — READY FOR ADHI');
    } catch {
      addLog('STAR EYE', 'Backend server (port 5050) offline. Start "node server.js" in STAR_EYE.');
      setVoiceState('BACKEND OFFLINE');
    }
  };

  const openModal = (mode, title, desc) => {
    setCapturedSig(null);
    setModalInput('');
    setModalStatus('');
    setModal({ open: true, mode, title, desc });
  };

  const recordVoiceSignature = async () => {
    try {
      setModalStatus('Listening for 2 seconds... Speak clearly!');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);

      const bins = new Float32Array(analyser.frequencyBinCount);
      const accum = new Array(analyser.frequencyBinCount).fill(0);
      let frames = 0;

      await new Promise((resolve) => {
        const iv = setInterval(() => {
          analyser.getFloatFrequencyData(bins);
          for (let i = 0; i < bins.length; i++) accum[i] += Math.max(0, bins[i] + 100);
          frames++;
        }, 50);
        setTimeout(() => {
          clearInterval(iv);
          resolve();
        }, 2000);
      });

      stream.getTracks().forEach((t) => t.stop());
      await ctx.close();
      setCapturedSig(accum.map((v) => Number((v / Math.max(1, frames)).toFixed(3))));
      setModalStatus('Voiceprint captured! Now click VERIFY.');
    } catch (err) {
      setModalStatus(`Mic error: ${err.message}`);
    }
  };

  const handleModalSubmit = async () => {
    const val = modalInput.trim();
    if (modal.mode === 'enroll') {
      if (!val || !capturedSig) {
        setModalStatus('Enter a secret passphrase AND record your 2s voiceprint.');
        return;
      }
      const { data } = await apiPost('/api/auth/enroll-voice', { passphrase: val, voiceSignature: capturedSig });
      setModalStatus(data.message);
      if (data.ok) {
        setSessionToken(data.token);
        localStorage.setItem('star_eye_token', data.token);
        setTimeout(() => setModal((m) => ({ ...m, open: false })), 800);
      }
    } else if (modal.mode === 'verify') {
      const { data } = await apiPost('/api/auth/verify-voice', { passphrase: val, voiceSignature: capturedSig });
      setModalStatus(data.message);
      if (data.ok) {
        setSessionToken(data.token);
        localStorage.setItem('star_eye_token', data.token);
        setTimeout(() => setModal((m) => ({ ...m, open: false })), 700);
      }
    } else if (modal.mode === 'creator-check') {
      const { data } = await apiPost('/api/auth/creator-check', { answer: val });
      setModalStatus(data.message);
      if (data.ok) {
        setCheckMs(10 * 60 * 1000);
        setTimeout(() => setModal((m) => ({ ...m, open: false })), 700);
      } else {
        speak('Unauthorized user detected. Locking system.');
      }
    } else if (modal.mode === 'otp') {
      const { data } = await apiPost('/api/auth/verify-otp', { otp: val });
      setModalStatus(data.message);
      if (data.ok) {
        setSessionToken(data.token);
        localStorage.setItem('star_eye_token', data.token);
        setTimeout(() => setModal((m) => ({ ...m, open: false })), 800);
      }
    } else if (modal.mode === 'ai-brain') {
      const isOllama = val.startsWith('ollama:');
      const payload = isOllama ? { ollamaModel: val.replace('ollama:', '').trim() } : { geminiApiKey: val };
      const { data } = await apiPost('/api/config/ai', payload);
      setModalStatus(data.message);
      if (data.ok) setTimeout(() => setModal((m) => ({ ...m, open: false })), 800);
    }
  };

  // Speech Recognition Setup
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;

    rec.onresult = (event) => {
      const transcript = event.results[event.results.length - 1][0].transcript.trim();
      if (wakeRef.current) {
        const lower = transcript.toLowerCase();
        if (lower.includes('star eye') || lower.includes('hey star') || lower.includes('stareye') || lower.includes('hey five') || lower.startsWith('five ')) {
          const cleaned = transcript.replace(/^(hey\s+)?(star\s*eye|five)[,\s]*/i, '').trim();
          if (cleaned) sendCommand(cleaned);
          else speak('Yes ADHI, I am listening.');
        }
      } else {
        setListening(false);
        sendCommand(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (wakeRef.current) {
        setTimeout(() => { try { rec.start(); } catch {} }, 300);
      }
    };
    recognitionRef.current = rec;
  }, []);

  const toggleListen = () => {
    const rec = recognitionRef.current;
    if (!rec) return;
    wakeRef.current = false;
    setWakeWord(false);
    rec.continuous = false;
    setListening(true);
    setVoiceState('LISTENING FOR ADHI...');
    try { rec.start(); } catch {}
  };

  const toggleWakeWord = () => {
    const rec = recognitionRef.current;
    if (!rec) return;
    const next = !wakeWord;
    wakeRef.current = next;
    setWakeWord(next);
    if (next) {
      rec.continuous = true;
      setVoiceState('WAKE WORD ACTIVE — SAY "STAR EYE ..."');
      try { rec.start(); } catch {}
    } else {
      rec.continuous = false;
      try { rec.stop(); } catch {}
      setVoiceState('STANDBY — READY FOR ADHI');
    }
  };

  // Status & Creator Check Timer
  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        setSysInfo({ ...data.system, voiceEnrolled: data.voiceEnrolled });
        setNetworkUrls(data.networkUrls || []);
        setCheckMs(data.msUntilNextCreatorCheck || 600000);
        const nr = await fetch('/api/nodes');
        const nd = await nr.json();
        if (nd.ok && Array.isArray(nd.nodes)) setNodesList(nd.nodes);
      } catch {
        setSysInfo(null);
      }
    };
    loadStatus();
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      setCheckMs((prev) => {
        const next = Math.max(0, prev - 1000);
        if (next === 0 && !modal.open) {
          speak('10 minute security check. Who is my creator?');
          openModal('creator-check', '10-MINUTE CREATOR VERIFICATION', 'Who is my creator? (Wrong answer locks STAR EYE & PC!)');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [modal.open]);

  const mins = String(Math.floor(checkMs / 60000)).padStart(2, '0');
  const secs = String(Math.floor((checkMs % 60000) / 1000)).padStart(2, '0');

  return (
    <>
      <DinoLoader key={loaderKey} onComplete={() => setHeroRevealed(true)} />
      <div className="noise-overlay" />
      <div className={`poster-shell ${heroRevealed ? 'is-revealed' : 'is-pre-reveal'}`}>
        {/* Top Meta Strip (Step 1: Navbar fades down) */}
        <header className="top-meta reveal-step reveal-1">
          <div className="meta-col">
            <div>3D ARTIST &amp; AI ARCHITECT</div>
            <div>BLENDER // AFTER EFFECTS // CLAUDE</div>
          </div>
          <div className="meta-globe">🌐</div>
          <div className="meta-col meta-center">
            <span className="dot-live" />
            <span>BASED IN<br />WORLDWIDE</span>
          </div>
          <div className="meta-col meta-right">
            <button
              className="btn-outline"
              style={{ padding: '5px 10px', fontSize: '0.7rem' }}
              onClick={() => {
                setHeroRevealed(false);
                setLoaderKey((k) => k + 1);
              }}
            >
              DINO ↻
            </button>
            <span className="year-txt">2026©</span>
            <div className="sticker-blue">VENOM STUDIO</div>
          </div>
        </header>

        {/* ACID BRUTAL Hero 3-Column: ADHI KANNAN (Left) | ADHI Face + Words (Middle) | 3D Venom + Intro (Right) */}
        <section className="venom-hero-grid">
          <div className="venom-hero-left">
            <div className="venom-title-stack reveal-step reveal-3">
              <div className="venom-title-white">ADHI</div>
              <div className="venom-title-lime">KANNAN</div>
            </div>

            <div className="venom-sub-row reveal-step reveal-2">
              <span className="venom-port-txt">PORTFOLIO</span>
              <span className="venom-arrow-badge">↗</span>
              <span className="venom-status-pill">{voiceState}</span>
            </div>

            {/* Compact Telemetry & Node Selector inside Hero Left */}
            <div className="venom-hero-meta reveal-step reveal-4">
              <div className="telemetry-box">
                {sysInfo ? (
                  <>
                    <div>Host: <strong>{sysInfo.hostname}</strong> // {sysInfo.cpuCores} Cores</div>
                    <div>RAM: {sysInfo.freeMemGb} / {sysInfo.totalMemGb} GB free // Lock: <strong>{sysInfo.voiceEnrolled ? 'ACTIVE' : 'OPEN'}</strong></div>
                  </>
                ) : (
                  <div>STAR EYE Workstation // Start <code>node server.js</code> for live PC telemetry.</div>
                )}
              </div>
              <select
                className="brutal-select"
                value={targetNode}
                onChange={(e) => setTargetNode(e.target.value)}
              >
                {nodesList.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id} ({n.online ? 'ONLINE' : 'OFFLINE'}) - {n.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* MIDDLE: ADHI Face + Hover-Reactive Words (in the exact red-circled space) */}
          <div className="venom-hero-mid reveal-step reveal-5">
            <AdhiFaceStage />
          </div>

          <div className="venom-hero-right reveal-step reveal-6">
            {/* Off-white Paper Panel with Bright Acid-Lime Circle behind Interactive 3D Venom */}
            <div className="venom-stage-paper">
              <div className="venom-lime-circle" />
              <div className="venom-r3f-wrap">
                <HeroSection />
              </div>
              <div className="venom-id-strip">ID: ADHI/2026/05 — DRAG 360°</div>
            </div>

            {/* Off-white Brutalist INTRODUCTION Card */}
            <div className="venom-intro-card">
              <div className="intro-arrow">↘</div>
              <div className="intro-head">INTRODUCTION</div>
              <p className="intro-body">
                I design bold 3D, motion &amp; AI experiences that cut through noise and deliver real impact.
              </p>
              <div className="intro-foot">
                <ul className="intro-list">
                  <li>BLENDER 3D</li>
                  <li>AFTER EFFECTS</li>
                  <li>CLAUDE AI</li>
                  <li>STAR EYE AGENT</li>
                </ul>
                <div className="intro-glyphs">
                  <span>🌐</span>
                  <span className="intro-plus-box">+</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid: Capabilities + Command Console */}
        <section className="bento-grid">
          <div className="bento-left">
            <div className="section-head">
              <h2>CAPABILITIES</h2>
              <span className="plus-glyph">+</span>
            </div>
            <div className="cap-list">
              {[
                ['✴', 'BLENDER 3D REACTOR', 'Generate & launch procedural 3D scenes', 'create a sci-fi reactor in blender'],
                ['✖', 'BLENDER 3D LOGO', 'Extruded STAR EYE metallic text mesh', 'create a 3d logo in blender'],
                ['⌖', 'SCREEN CAPTURE', 'Instant PNG snapshot to Pictures', 'take screenshot'],
                ['◎', 'APP LAUNCHER', 'Open Chrome, VS Code, Terminal, Blender', 'open chrome'],
                ['⊞', 'PC TELEMETRY', 'Live CPU, RAM, and battery diagnostics', 'system status']
              ].map(([icon, title, sub, cmd]) => (
                <button key={title} className="cap-item" onClick={() => sendCommand(cmd)}>
                  <span className="cap-icon">{icon}</span>
                  <div>
                    <strong>{title}</strong>
                    <small>{sub}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bento-right">
            <div className="section-head lime-head">
              <h2>COMMAND CONSOLE</h2>
              <span className="arrow-circle">→</span>
            </div>

            <div className="mic-bar">
              <button className={`btn-mic ${listening ? 'listening' : ''}`} onClick={toggleListen}>
                🎤 LISTEN
              </button>
              <button className="btn-outline" onClick={toggleWakeWord}>
                🎧 WAKE: {wakeWord ? 'ON' : 'OFF'}
              </button>
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendCommand(cmdInput)}
                placeholder="TELL STAR EYE ANYTHING (ENGLISH / TANGLISH)..."
              />
              <button className="btn-primary" onClick={() => sendCommand(cmdInput)}>EXECUTE</button>
            </div>

            <div className="chat-log">
              {logs.map((m, i) => (
                <div key={i} className={`msg ${m.sender === 'ADHI' ? 'user' : 'ai'}`}>
                  <strong>{m.sender}:</strong> {m.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          </div>
        </section>

        {/* Acid-Lime Stats Strip */}
        <section className="lime-strip">
          <div className="stat-cell">
            <div className="stat-big">{mins}:{secs}</div>
            <div className="stat-sub">CREATOR CHECK<br />COUNTDOWN</div>
          </div>
          <div className="stat-cell">
            <div className="stat-big">24/7</div>
            <div className="stat-sub">LOCAL + REMOTE<br />NODE ACCESS</div>
          </div>
          <div className="stat-cell">
            <div className="stat-big">100%</div>
            <div className="stat-sub">ADHI VOICE<br />AUTHORITY</div>
          </div>
          <div className="stat-cell stat-arrow">
            <span>↗</span>
          </div>
        </section>

        {/* Scroll-Down Curved Arc Project & Video Showcase */}
        {/* Below-the-fold 3D sections lazy-loaded for instant boot & 60fps */}
        <Suspense fallback={null}>
          <ProjectCarousel />
          <AppShowcase />
        </Suspense>

        {/* Footer */}
        <footer className="poster-footer">
          <div className="footer-cta">
            <div className="cta-white">LET'S CREATE <span className="cta-arrow-big">↗</span></div>
            <div className="cta-lime">SOMETHING REAL.</div>
          </div>

          <div className="footer-controls">
            <div className="mono-label" style={{ color: 'var(--lime)' }}>CONTACT // ADHI</div>
            <div className="network-box">
              <div>adhimilu@gmail.com</div>
              <div>@venomstudio.adhi</div>
            </div>
            <div className="ctrl-buttons">
              <button className="btn-outline" onClick={() => openModal('ai-brain', 'CONFIGURE AI BRAIN', 'Paste Gemini API Key or type "ollama:llama3.2" for local AI.')}>AI BRAIN</button>
              <button className="btn-outline" onClick={() => openModal('enroll', 'ENROLL ADHI VOICEPRINT', 'Speak for 2s and set a backup passphrase.')}>ENROLL VOICE</button>
              <button className="btn-outline" onClick={async () => {
                openModal('otp', 'EMAIL OTP RECOVERY (adhimilu@gmail.com)', 'Requesting OTP...');
                const { data } = await apiPost('/api/auth/request-otp', {});
                setModalStatus(data.message);
              }}>EMAIL OTP</button>
              <button className="btn-danger" onClick={() => sendCommand('lock pc')}>LOCK PC</button>
            </div>
          </div>

          <div className="work-together-card">
            <div className="wt-arrow">↗</div>
            <div className="wt-title">WORK<br />TOGETHER</div>
            <div className="wt-stripes">///////////////</div>
          </div>
        </footer>
      </div>

      {/* Security Modal */}
      {modal.open && (
        <div className="modal">
          <div className="modal-card">
            <h2>{modal.title}</h2>
            <p>{modal.desc}</p>
            <input
              type="text"
              value={modalInput}
              onChange={(e) => setModalInput(e.target.value)}
              placeholder="Enter answer / passphrase / OTP..."
            />
            <div className="modal-actions">
              {(modal.mode === 'enroll' || modal.mode === 'verify') && (
                <button className="btn-outline" onClick={recordVoiceSignature}>🎤 Record Voiceprint (2s)</button>
              )}
              <button className="btn-primary" onClick={handleModalSubmit}>VERIFY</button>
              {modal.mode !== 'creator-check' && (
                <button className="btn-outline" onClick={() => setModal((m) => ({ ...m, open: false }))}>Cancel</button>
              )}
            </div>
            <div className="modal-status">{modalStatus}</div>
          </div>
        </div>
      )}
    </>
  );
}
