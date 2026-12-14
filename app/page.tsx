'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';

type Msg =
  | { id: number; from: 'user'; text: string }
  | { id: number; from: 'bot'; text: string }
  | { id: number; from: 'handoff'; text: string; question: string; savedEmail?: string; error?: string; sending?: boolean };

import { KEY_STORAGE, SETUP_STORAGE } from '@/lib/storage-keys';

type Info = { business: string; greeting: string; suggestions: string[] };
const FALLBACK: Info = { business: 'Customer chat', greeting: 'Hi! 👋 How can I help?', suggestions: [] };
let nextId = 1;

export default function ChatPage() {
  const [info, setInfo] = useState<Info | null>(null);
  const visitorSetup = useRef<unknown>(null); // public demo: this visitor's own "Bot setup"
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'mock' | 'ai'>('mock');
  const [showKey, setShowKey] = useState(false);
  const [key, setKey] = useState('');
  const [keyDraft, setKeyDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { setKey(sessionStorage.getItem(KEY_STORAGE) ?? ''); } catch { /* storage blocked */ }
    fetch('/api/setup', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: Info & { perVisitor?: boolean }) => {
        if (d.perVisitor) {
          try {
            const saved = localStorage.getItem(SETUP_STORAGE);
            if (saved) {
              const s = JSON.parse(saved);
              visitorSetup.current = s;
              return setInfo({ business: s.business, greeting: s.greeting, suggestions: s.suggestions ?? [] });
            }
          } catch { /* storage blocked or bad JSON: use the shop's setup */ }
        }
        setInfo({ business: d.business, greeting: d.greeting, suggestions: d.suggestions ?? [] });
      })
      .catch(() => setInfo(FALLBACK));
  }, []);
  useEffect(() => { if (info) document.title = `${info.business} · Ask us`; }, [info]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  const asked = msgs.some((m) => m.from === 'user');

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput('');
    setMsgs((m) => [...m, { id: nextId++, from: 'user', text: q }]);
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(key ? { 'x-openrouter-key': key } : {}) },
        body: JSON.stringify({ question: q, ...(visitorSetup.current ? { setup: visitorSetup.current } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setMode(data.mode);
      setMsgs((m) => [
        ...m,
        data.handoff
          ? { id: nextId++, from: 'handoff', text: data.reply, question: q }
          : { id: nextId++, from: 'bot', text: data.reply },
      ]);
    } catch (err) {
      setMsgs((m) => [...m, { id: nextId++, from: 'bot', text: `⚠️ ${(err as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  async function saveEmail(msgId: number, question: string, email: string) {
    const update = (patch: Partial<Extract<Msg, { from: 'handoff' }>>) =>
      setMsgs((m) => m.map((x) => (x.id === msgId && x.from === 'handoff' ? { ...x, ...patch } : x)));
    update({ sending: true, error: undefined });
    try {
      const res = await fetch('/api/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      update({ savedEmail: email.trim().toLowerCase(), sending: false });
    } catch (err) {
      update({ error: (err as Error).message, sending: false });
    }
  }

  function saveKey() {
    const k = keyDraft.trim();
    setKey(k);
    try { if (k) sessionStorage.setItem(KEY_STORAGE, k); else sessionStorage.removeItem(KEY_STORAGE); } catch { /* ignore */ }
    setKeyDraft('');
    setShowKey(false);
  }

  return (
    <main className="shell">
      <header className="top">
        <div className="logo">{info ? info.business.slice(0, 1).toUpperCase() : ''}</div>
        <div>
          <h1>{info?.business ?? '\u00a0'}</h1>
          <p>Instant answers · a real person when needed</p>
        </div>
      </header>

      <div className="msgs">
        {info && <div className="bubble bot">{info.greeting}</div>}
        {msgs.map((m) =>
          m.from === 'handoff' ? (
            <HandoffBubble key={m.id} msg={m} onSave={(email) => saveEmail(m.id, m.question, email)} />
          ) : (
            <div key={m.id} className={`bubble ${m.from === 'user' ? 'user' : 'bot'}`}>{m.text}</div>
          ),
        )}
        {!asked && info && info.suggestions.length > 0 && (
          <div className="chips">
            {info.suggestions.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}
          </div>
        )}
        {busy && <div className="bubble bot typing">Typing…</div>}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={(e: FormEvent) => { e.preventDefault(); ask(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question…" maxLength={500} aria-label="Your question" />
        <button type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>

      {showKey && (
        <div className="keybox">
          Paste your own <b>OpenRouter</b> key to chat with the real AI (gpt-4o-mini, billed to your account).
          It stays in this browser tab and is only sent along with your messages. It's never saved on our side.
          <div className="row">
            <input type="password" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} placeholder="sk-or-..." aria-label="OpenRouter key" />
            <button type="button" onClick={saveKey}>Use</button>
          </div>
        </div>
      )}
      <div className="foot">
        <span>
          <span className="dot" style={{ background: key || mode === 'ai' ? '#16a34a' : '#f59e0b' }} />
          {key ? 'Real AI (your key)' : mode === 'ai' ? 'Real AI' : 'Free demo mode'}
          {' · '}
          {key ? (
            <button className="linkbtn" onClick={() => { setKeyDraft(''); saveKeyClear(); }}>turn off</button>
          ) : (
            <button className="linkbtn" onClick={() => setShowKey((v) => !v)}>use your own AI key</button>
          )}
        </span>
        <a href="/admin">Staff</a>
      </div>
    </main>
  );

  function saveKeyClear() {
    setKey('');
    try { sessionStorage.removeItem(KEY_STORAGE); } catch { /* ignore */ }
  }
}

function HandoffBubble({ msg, onSave }: { msg: Extract<Msg, { from: 'handoff' }>; onSave: (email: string) => void }) {
  const [email, setEmail] = useState('');
  if (msg.savedEmail) {
    // Keep the bot's question visible, so the chat still reads naturally afterwards.
    return (
      <>
        <div className="bubble bot">{msg.text}</div>
        <div className="bubble bot">✅ Thanks! Our team will email you at <b>{msg.savedEmail}</b> within 1 business day.</div>
      </>
    );
  }
  return (
    <div className="bubble bot handoff">
      {msg.text}
      <form className="email-row" onSubmit={(e) => { e.preventDefault(); onSave(email); }}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" aria-label="Your email" />
        <button type="submit" disabled={msg.sending || !email.trim()}>{msg.sending ? '…' : 'Send'}</button>
      </form>
      {msg.error && <div className="error">{msg.error}</div>}
    </div>
  );
}
