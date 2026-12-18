import { useEffect, useRef, useState } from 'react';
import HeroSection from './components/HeroSection';
import ProjectCarousel from './components/ProjectCarousel';

export default function App() {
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
      <div className="noise-overlay" />
      <div className="poster-shell">
        {/* Top Meta Strip */}
        <header className="top-meta">
          <div className="meta-col">
            <div>CREATOR: ADHI</div>
            <div>DISTRIBUTED AI AGENT</div>
            <div>VOICE + PC + BLENDER</div>
          </div>
          <div className="meta-col meta-center">
            <span className="dot-live" />
            <span>ACTIVE WORKSTATION<br />MULTI-NODE READY</span>
          </div>
          <div className="meta-col meta-right">
            <div className="sticker-blue">SYSTEMS ONLINE</div>
            <div className="year-block">
              <span>🌐</span>
              <span className="year-txt">2026</span>
            </div>
          </div>
        </header>

        {/* Massive Hero Title */}
        <section className="hero-banner">
          <h1 className="mega-title">STAR EYE</h1>
        </section>

        {/* Hero Split: Manifesto + R3F Venom 3D Logo + Lime Tape Card */}
        <section className="hero-split">
          <div className="hero-left">
            <div className="lime-asterisk">✳</div>
            <p className="manifesto-lead">
              I EXECUTE BOLD TASKS THAT AUTOMATE, CREATE, AND CONTROL YOUR SYSTEM.
            </p>
            <div className="telemetry-box">
              {sysInfo ? (
                <>
                  <div>Host: <strong>{sysInfo.hostname}</strong></div>
                  <div>CPU: {sysInfo.cpuCores} cores</div>
                  <div>RAM: {sysInfo.freeMemGb} / {sysInfo.totalMemGb} GB free</div>
                  <div>Voice Lock: <strong>{sysInfo.voiceEnrolled ? 'ACTIVE' : 'NOT ENROLLED'}</strong></div>
                </>
              ) : (
                <div>Start <code>node server.js</code> in STAR_EYE for PC telemetry.</div>
              )}
            </div>

            <div>
              <label className="mono-label">TARGET PC NODE</label>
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

            <div className="stamp-blue">ADHI<br />ONLY</div>
          </div>

          <div className="core-frame">
            <HeroSection />
            <div className="voice-state">{voiceState}</div>
          </div>

          <div className="hero-right-tape">
            <div className="tape-card">
              <div className="tape-crown">👑</div>
              <div className="tape-words">
                <span>VOICE</span>
                <span>BLENDER</span>
                <span>CONTROL</span>
              </div>
              <div className="tape-underline" />
              <div className="tape-sub">REACT THREE FIBER // VENOM SYMBIOTE CORE</div>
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
        <ProjectCarousel />

        {/* Footer */}
        <footer className="poster-footer">
          <div className="footer-cta">
            <div className="cta-white">LET'S</div>
            <div className="cta-lime">CONTROL</div>
            <div className="cta-sub">EVERYTHING REAL.</div>
          </div>

          <div className="footer-controls">
            <div className="mono-label" style={{ color: 'var(--lime)' }}>SECURITY &amp; AI CONTROLS</div>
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
            <div className="network-box">
              {networkUrls.length > 0 && (
                <>
                  <strong>Remote Access URLs:</strong><br />
                  {networkUrls.map((u) => <div key={u}><code>{u}</code></div>)}
                </>
              )}
            </div>
          </div>

          <div className="footer-sticker">
            <div className="sticker-paper">
              <div className="sticker-brackets">[ ✳ ]</div>
              <div className="sticker-caption">MAKE IT BOLD.<br />MAKE IT ADHI'S.</div>
              <div className="barcode">||| || ||| | |||| |||</div>
            </div>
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
