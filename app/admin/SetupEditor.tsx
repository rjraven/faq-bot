'use client';

import { useEffect, useState } from 'react';
import { SETUP_STORAGE } from '@/lib/storage-keys';
import type { BotSetup, SetupFaq } from '@/lib/setup';

type Limits = { business: number; greeting: number; suggestions: number; instructions: number; faqs: number; q: number; a: number };

/**
 * "Bot setup" tab: the business name, greeting, quick questions, extra instructions and FAQs.
 * Normal mode: saved in the database, so every customer sees it.
 * Public demo: saved only in this visitor's browser, so nobody can change the bot for others.
 */
export default function SetupEditor() {
  const [form, setForm] = useState<BotSetup | null>(null);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [perVisitor, setPerVisitor] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    fetch('/api/admin/setup', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setLimits(d.limits);
        setPerVisitor(d.perVisitor);
        let setup: BotSetup = d.setup;
        if (d.perVisitor) {
          try {
            const saved = localStorage.getItem(SETUP_STORAGE);
            if (saved) setup = JSON.parse(saved);
          } catch { /* ignore */ }
        }
        setForm(setup);
      })
      .catch(() => setStatus({ kind: 'error', text: "Couldn't load the setup." }));
  }, []);

  if (!form || !limits) return <div className="card"><p className="sub">{status?.text ?? 'Loading…'}</p></div>;

  const change = (patch: Partial<BotSetup>) => { setForm({ ...form, ...patch }); setStatus(null); };
  const changeFaq = (i: number, patch: Partial<SetupFaq>) => {
    const faqs = form.faqs.map((f, j) => {
      if (j !== i) return f;
      const next = { ...f, ...patch };
      if (patch.q !== undefined) delete next.tags; // the free mock mode's keywords no longer fit an edited question
      return next;
    });
    change({ faqs });
  };

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setup: form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      if (data.perVisitor) localStorage.setItem(SETUP_STORAGE, JSON.stringify(data.setup));
      setForm(data.setup);
      setStatus({ kind: 'ok', text: data.perVisitor ? 'Saved in this browser ✓ Open the chat to test it.' : 'Saved ✓ Customers see it now.' });
    } catch (err) {
      setStatus({ kind: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!confirmReset) return setConfirmReset(true);
    setConfirmReset(false);
    const res = await fetch('/api/admin/setup', { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return setStatus({ kind: 'error', text: data.error || 'Could not reset.' });
    try { localStorage.removeItem(SETUP_STORAGE); } catch { /* ignore */ }
    setForm(data.setup);
    setStatus({ kind: 'ok', text: 'Back to the Toledo Bike Repair example ✓' });
  }

  return (
    <div className="setup">
      {perVisitor && (
        <p className="notice">Demo: your changes are saved <b>only in this browser</b>. Other visitors still see the bike shop.</p>
      )}

      <div className="card">
        <label>Business name
          <input value={form.business} maxLength={limits.business} onChange={(e) => change({ business: e.target.value })} placeholder="e.g. Lapu-Lapu Dental Clinic" />
        </label>
        <label>Greeting
          <input value={form.greeting} maxLength={limits.greeting} onChange={(e) => change({ greeting: e.target.value })} placeholder="Hi! 👋 How can I help?" />
        </label>
        <label>Quick questions <span className="muted">(one per line, up to {limits.suggestions})</span>
          <textarea rows={3} value={form.suggestions.join('\n')} onChange={(e) => change({ suggestions: e.target.value.split('\n').slice(0, limits.suggestions) })} />
        </label>
        <label>Extra instructions <span className="muted">(optional: tone, language, wording)</span>
          <textarea rows={3} value={form.instructions} maxLength={limits.instructions} onChange={(e) => change({ instructions: e.target.value })}
            placeholder="e.g. Be warm and short. If the customer writes in Cebuano, answer in Cebuano." />
          <span className="muted small">The bot still answers only from the FAQs below. These can't override that.</span>
        </label>
      </div>

      <h2>FAQs <span className="muted">({form.faqs.length}/{limits.faqs}) · the bot's only knowledge</span></h2>
      <div className="card faqs">
        {form.faqs.map((f, i) => (
          <div className="faq" key={i}>
            <span className="num">{i + 1}</span>
            <div className="fields">
              <input value={f.q} maxLength={limits.q} onChange={(e) => changeFaq(i, { q: e.target.value })} placeholder="Question" aria-label={`Question ${i + 1}`} />
              <textarea rows={2} value={f.a} maxLength={limits.a} onChange={(e) => changeFaq(i, { a: e.target.value })} placeholder="Answer" aria-label={`Answer ${i + 1}`} />
            </div>
            <button className="remove" title="Remove" aria-label={`Remove FAQ ${i + 1}`} onClick={() => change({ faqs: form.faqs.filter((_, j) => j !== i) })}>×</button>
          </div>
        ))}
        {form.faqs.length < limits.faqs && (
          <button className="add" onClick={() => change({ faqs: [...form.faqs, { q: '', a: '' }] })}>+ Add a question</button>
        )}
      </div>

      <div className="savebar">
        <button className="save" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button className="linkbtn" onClick={reset} onBlur={() => setConfirmReset(false)}>
          {confirmReset ? 'Click again to reset' : 'Reset to example'}
        </button>
        <a className="test" href="/">Test in chat →</a>
        {status && <span className={status.kind === 'ok' ? 'okmsg' : 'error'}>{status.text}</span>}
      </div>
    </div>
  );
}
