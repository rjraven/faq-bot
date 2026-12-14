'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import SetupEditor from './SetupEditor';

type Item = { id: number; question: string; email: string; created_at: string };

const DEMO_HINT = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD;

export default function AdminPage() {
  const [state, setState] = useState<'loading' | 'login' | 'list'>('loading');
  const [items, setItems] = useState<Item[]>([]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'questions' | 'setup'>('questions');

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/handoffs', { cache: 'no-store' });
    if (res.status === 401) return setState('login');
    const data = await res.json();
    setItems(data.items ?? []);
    setState('list');
  }, []);

  useEffect(() => { load(); }, [load]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return setError((await res.json()).error || 'Login failed.');
    setPassword('');
    load();
  }

  async function resolve(id: number) {
    const res = await fetch('/api/admin/handoffs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) setItems((list) => list.filter((i) => i.id !== id));
  }

  async function logout() {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setState('login');
  }

  if (state === 'loading') return <main className="admin"><p className="sub">Loading…</p></main>;

  if (state === 'login') {
    return (
      <main className="login card">
        <h1 style={{ fontSize: 19, margin: 0 }}>🔒 Staff login</h1>
        <form onSubmit={login}>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" aria-label="Admin password" autoFocus />
          <button className="primary" type="submit">Log in</button>
        </form>
        {error && <div className="error">{error}</div>}
        {DEMO_HINT && <p className="hint">Public demo password: <b>{DEMO_HINT}</b> (emails are hidden in the demo).</p>}
        <p className="hint"><a href="/">← Back to chat</a></p>
      </main>
    );
  }

  return (
    <main className="admin">
      <div className="bar">
        <h1>Staff page</h1>
        <button className="linkbtn" onClick={logout}>Log out</button>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'questions'} className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}>
          Questions to answer{items.length ? ` (${items.length})` : ''}
        </button>
        <button role="tab" aria-selected={tab === 'setup'} className={tab === 'setup' ? 'on' : ''} onClick={() => setTab('setup')}>
          Bot setup
        </button>
      </div>

      {tab === 'setup' ? (
        <SetupEditor />
      ) : (
        <>
          <p className="sub">Questions the bot couldn't answer. Email the customer, then click Resolved.</p>
          <div className="card">
            {items.length === 0 ? (
              <div className="empty">🎉 All caught up. No open questions.</div>
            ) : (
              items.map((i) => (
                <div className="item" key={i.id}>
                  <div>
                    <div className="q">“{i.question}”</div>
                    <div className="meta">{i.email} · {new Date(i.created_at).toLocaleString()}</div>
                  </div>
                  <button onClick={() => resolve(i.id)}>✓ Resolved</button>
                </div>
              ))
            )}
          </div>
        </>
      )}
      <p className="hint"><a href="/">← Back to chat</a></p>
    </main>
  );
}
