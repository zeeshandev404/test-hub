'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Wallet, ShoppingBag, CheckCircle2, Users, FileQuestion, BookOpen, Briefcase,
  FileText, ListChecks, Eye, Sparkles, Megaphone, Upload, Database, LayoutDashboard,
} from 'lucide-react';
import { Card, Badge, Alert, EmptyState, LoadingState, btnPrimary, btnGhost, input, label, hint } from './ui';
import { apiClient, currentUser, API_URL, token } from '@/lib/api';

const READ_ONLY = ['orders', 'payments', 'entitlements']; // sales change only via verified JazzCash callbacks
const MODULE_GROUPS: [string, string[]][] = [
  ['Sales & payments', ['orders', 'payments', 'entitlements']],
  ['Content', ['mcqs', 'pastPapers', 'mockTests', 'currentAffairs', 'articles']],
  ['Catalogue', ['subjects', 'topics', 'authorities', 'departments', 'jobs']],
  ['Site', ['contentSources', 'notifications']],
];
const MODULE_LABELS: Record<string, string> = {
  orders: 'Orders', payments: 'Payments', entitlements: 'Entitlements', mcqs: 'MCQs',
  subjects: 'Subjects', topics: 'Topics', authorities: 'Authorities', departments: 'Departments',
  jobs: 'Jobs', pastPapers: 'Past Papers', mockTests: 'Mock Tests', currentAffairs: 'Current Affairs',
  articles: 'Articles', contentSources: 'Content Sources', notifications: 'Notifications',
};

export function AdminPanel() {
  const [user, setUser] = useState<any>(undefined); // undefined = checking (avoids SSR mismatch)
  const [metrics, setMetrics] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [module, setModule] = useState<string>('mcqs');
  const [rows, setRows] = useState<any[]>([]);
  const [rowsLoading, setRowsLoading] = useState(false);
  const [form, setForm] = useState('{\n  "status": "draft"\n}');
  const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const [ads, setAds] = useState<any>(null);
  const [importResult, setImportResult] = useState<any>(null);

  async function loadModule(m: string) {
    setModule(m); setRowsLoading(true);
    try { const data = await apiClient(`/admin/${m}?limit=50`); setRows(data.items || []); }
    catch (e: any) { setError(e.message); }
    finally { setRowsLoading(false); }
  }
  useEffect(() => {
    const u = currentUser(); setUser(u);
    if (!u || !['admin', 'moderator'].includes(u.role)) return;
    apiClient('/admin/metrics').then(setMetrics).catch((e: any) => setError(e.message));
    apiClient('/admin/analytics').then(setAnalytics).catch(() => {});
    apiClient('/admin/ads').then(setAds).catch(() => {});
    loadModule('mcqs');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (user === undefined) return <LoadingState label="Checking admin access…" />;
  if (!user) return <EmptyState title="Admin login required" body="Log in with an administrator account to manage Test Hub content." href="/login" cta="Login" />;
  if (!['admin', 'moderator'].includes(user.role)) return <EmptyState title="Access denied" body="Your account does not have administrator or moderator permissions." href="/account" cta="My Account" />;

  async function create() {
    setError(''); setMessage('');
    try { const doc = await apiClient(`/admin/${module}`, { method: 'POST', body: form }); setMessage(`Created ${doc.id}.`); loadModule(module); }
    catch (e: any) { setError(e.message); }
  }
  async function setStatus(row: any, status: string) {
    try { await apiClient(`/admin/${module}/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); loadModule(module); }
    catch (e: any) { setError(e.message); }
  }
  async function removeRow(row: any) {
    if (!window.confirm(`Delete this ${module} record permanently?`)) return;
    try { await apiClient(`/admin/${module}/${row.id}`, { method: 'DELETE' }); loadModule(module); }
    catch (e: any) { setError(e.message); }
  }
  async function importFile(file: File, commit: boolean) {
    const fd = new FormData(); fd.append('file', file); fd.append('commit', String(commit));
    const r = await fetch(`${API_URL}/api/admin/mcqs/import`, { method: 'POST', headers: { Authorization: `Bearer ${token()}` }, body: fd });
    const json = await r.json();
    if (!r.ok) { setError(json?.error?.message || 'Import failed.'); return; }
    setImportResult(json.data); if (commit) loadModule('mcqs');
  }
  async function uploadPaper(file: File, formEl: HTMLFormElement) {
    const fd = new FormData(formEl); fd.append('file', file);
    const r = await fetch(`${API_URL}/api/admin/past-papers/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token()}` }, body: fd });
    const json = await r.json();
    if (!r.ok) { setError(json?.error?.message || 'Upload failed.'); return; }
    setMessage(`Past paper uploaded as draft: ${json.data.title}. Publish it from the pastPapers module after verification.`);
  }
  const chartData = analytics ? Object.entries(analytics.byType || {}).map(([type, count]) => ({ type, count })) : [];

  const salesStats = metrics ? [
    { icon: Wallet, label: 'Revenue (Rs.)', value: metrics.revenueRupees ?? 0 },
    { icon: ShoppingBag, label: 'Orders', value: metrics.totalOrders ?? 0 },
    { icon: CheckCircle2, label: 'Paid orders', value: metrics.paidOrders ?? 0 },
    { icon: Users, label: 'Users', value: metrics.totalUsers },
  ] : [];
  const contentStats = metrics ? [
    { icon: FileQuestion, label: 'MCQs', value: metrics.totalMcqs },
    { icon: BookOpen, label: 'Subjects', value: metrics.totalSubjects },
    { icon: Briefcase, label: 'Jobs', value: metrics.totalJobs },
    { icon: FileText, label: 'Past papers published', value: `${metrics.publishedPapers}/${metrics.totalPastPapers}` },
    { icon: ListChecks, label: 'Review queue', value: metrics.contentReviewQueue },
  ] : [];
  const activityStats = metrics ? [
    { icon: Eye, label: 'Test attempts', value: metrics.totalTestAttempts },
    { icon: Users, label: 'New today', value: metrics.newRegistrationsToday },
    { icon: Sparkles, label: 'AI requests', value: metrics.aiRequests },
    { icon: Megaphone, label: 'Ads', value: metrics.adsEnabled ? 'Enabled' : 'Disabled' },
  ] : [];

  const StatRow = ({ title, stats }: { title: string; stats: typeof salesStats }) => (
    <section aria-label={title}>
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">{title}</h2>
      <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map(s => (
          <Card key={s.label} className="p-4 sm:p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-brand"><s.icon size={17} aria-hidden /></span>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-navy">{s.value}</p>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{s.label}</p>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-navy">
            <LayoutDashboard className="text-brand" aria-hidden /> Admin Control Panel
          </h1>
          <p className="mt-1.5 text-slate-500">Real counts from the database. Content changes need no code deployment.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => loadModule('orders')} className={btnGhost}><Wallet size={15} /> View orders</button>
          <Link href="/" className={btnGhost}>View site</Link>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      {/* ---------- Overview ---------- */}
      {!metrics && !error && <LoadingState label="Loading overview metrics…" />}
      {metrics && (
        <div className="space-y-6">
          <StatRow title="Sales & revenue — Rs. 100 guess papers" stats={salesStats} />
          <StatRow title="Content" stats={contentStats} />
          <StatRow title="Activity" stats={activityStats} />
        </div>
      )}
      {chartData.length > 0 && (
        <Card>
          <h2 className="font-bold text-navy">Recorded events by type</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}><XAxis dataKey="type" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#1D5FD6" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* ---------- Module browser ---------- */}
      <section aria-label="Content modules" className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight text-navy">Manage content &amp; sales records</h2>
        <div className="space-y-3">
          {MODULE_GROUPS.map(([group, mods]) => (
            <div key={group} className="flex flex-wrap items-center gap-2">
              <span className="w-36 shrink-0 text-xs font-bold uppercase tracking-wider text-slate-400">{group}</span>
              {mods.map(m => (
                <button key={m} onClick={() => loadModule(m)} aria-pressed={module === m}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${module === m ? 'bg-navy text-white shadow-card' : 'border border-line bg-white text-ink hover:border-brand/40 hover:text-brand'}`}>
                  {MODULE_LABELS[m] || m}{READ_ONLY.includes(m) ? ' · read-only' : ''}
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-navy">{MODULE_LABELS[module] || module}</h2>
            <Badge tone="grey">{rows.length} shown</Badge>
            {READ_ONLY.includes(module) && <Badge tone="amber">Read-only — changed only by verified JazzCash callbacks</Badge>}
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Title / Question</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={row.id} className="border-b border-line/60 transition hover:bg-mist/60">
                    <td className="max-w-md py-3 pr-3">
                      <span className="line-clamp-2 font-medium text-ink">{row.jobTitle || row.title || row.name || row.question || row.id}</span>
                      <span className="text-xs text-slate-400">
                        {row.jobSlug || row.slug || row.subject || ''}
                        {row.amountPaisa ? ` · Rs. ${row.amountPaisa / 100}` : ''}
                        {row.txnRefNo ? ` · ${row.txnRefNo}` : ''}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <Badge tone={row.status === 'published' || row.status === 'paid' || row.status === 'active' ? 'green' : row.status === 'failed' ? 'red' : 'amber'}>
                        {row.status || 'draft'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap py-3">
                      {READ_ONLY.includes(module)
                        ? <span className="text-xs text-slate-400">read-only</span>
                        : <>
                          <button onClick={() => setStatus(row, row.status === 'published' ? 'draft' : 'published')} className="mr-3 font-semibold text-brand hover:underline">{row.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                          <button onClick={() => { setForm(JSON.stringify(row, null, 2)); setMessage('Record loaded into the editor. Edit the JSON, then use “Save changes”.'); }} className="mr-3 font-semibold text-slate-600 hover:underline">Edit</button>
                          <button onClick={() => removeRow(row)} className="font-semibold text-red-600 hover:underline">Delete</button>
                        </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rowsLoading && <p className="py-6 text-sm text-slate-500" role="status">Loading {MODULE_LABELS[module] || module}…</p>}
            {!rowsLoading && !rows.length && (
              <p className="py-6 text-sm leading-6 text-slate-500">
                {READ_ONLY.includes(module)
                  ? 'No sales records yet. Orders appear here when students buy a guess paper.'
                  : 'No records yet. Create the first one with the editor, or use bulk import below.'}
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><Database size={17} className="text-brand" aria-hidden /> Create / edit {MODULE_LABELS[module] || module}</h2>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              JSON editor for full field control (SEO title/description, source, verification, syllabus distribution, etc.).
              Include <code className="rounded bg-mist px-1">id</code> to save changes to an existing record.
              {READ_ONLY.includes(module) && ' Sales modules are read-only; do not edit them here.'}
            </p>
            <label className="sr-only" htmlFor="admin-json">Record JSON</label>
            <textarea id="admin-json" className={`${input} mt-3 font-mono text-xs leading-5`} rows={12} value={form} onChange={e => setForm(e.target.value)} spellCheck={false} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={create} disabled={READ_ONLY.includes(module)} className={btnPrimary}>Create</button>
              <button disabled={READ_ONLY.includes(module)}
                onClick={async () => {
                  try {
                    const body = JSON.parse(form);
                    if (!body.id) throw new Error('Include the record id to save changes.');
                    await apiClient(`/admin/${module}/${body.id}`, { method: 'PATCH', body: JSON.stringify(body) });
                    setMessage('Changes saved.'); loadModule(module);
                  } catch (e: any) { setError(e.message); }
                }} className={btnGhost}>Save changes</button>
            </div>
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><Upload size={17} className="text-brand" aria-hidden /> Bulk MCQ import (CSV / Excel)</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">Preview validates columns, duplicates and answers before anything is inserted.</p>
            <a href={`${API_URL}/api/admin/mcqs/import/template`} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">Download CSV template</a>
            <div className="mt-4 space-y-4">
              <div>
                <label className={label} htmlFor="import-preview">1. Preview import (nothing inserted)</label>
                <input id="import-preview" type="file" accept=".csv,.xlsx,.xls" className={input} onChange={e => e.target.files?.[0] && importFile(e.target.files[0], false)} />
              </div>
              <div>
                <label className={label} htmlFor="import-commit">2. Import valid rows as drafts</label>
                <input id="import-commit" type="file" accept=".csv,.xlsx,.xls" className={input} onChange={e => e.target.files?.[0] && importFile(e.target.files[0], true)} />
                <p className={hint}>Imported MCQs start as drafts — review and publish them from the MCQs module.</p>
              </div>
            </div>
            {importResult && (
              <div className="mt-4 rounded-xl bg-mist p-4 text-sm leading-6 text-slate-600">
                <p><strong className="text-navy">{importResult.validRows}</strong> valid of {importResult.totalRows} rows{importResult.commit ? ` · ${importResult.inserted} inserted` : ' · preview only'}.</p>
                {importResult.errors?.slice(0, 5).map((e: any) => <p key={e.row} className="text-red-700">Row {e.row}: {e.errors.join('; ')}</p>)}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><FileText size={17} className="text-brand" aria-hidden /> Upload past paper (PDF)</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">Genuine papers only, with a source reference. Uploads start as drafts until verified and published.</p>
            <form onSubmit={e => { e.preventDefault(); const f = (e.currentTarget.elements.namedItem('paperFile') as HTMLInputElement).files?.[0]; if (f) uploadPaper(f, e.currentTarget); }} className="mt-4 space-y-3">
              <div><label className={label} htmlFor="paper-title">Title</label>
                <input id="paper-title" name="title" className={input} placeholder="e.g. PPSC Lecturer English 2025" required /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className={label} htmlFor="paper-authority">Authority slug</label>
                  <input id="paper-authority" name="authoritySlug" className={input} placeholder="ppsc" /></div>
                <div><label className={label} htmlFor="paper-department">Department slug</label>
                  <input id="paper-department" name="departmentSlug" className={input} placeholder="education-department" /></div>
                <div><label className={label} htmlFor="paper-job">Job slug</label>
                  <input id="paper-job" name="jobSlug" className={input} placeholder="education-department-lecturer" /></div>
                <div><label className={label} htmlFor="paper-year">Year</label>
                  <input id="paper-year" name="year" type="number" className={input} placeholder="2025" /></div>
              </div>
              <div><label className={label} htmlFor="paper-source">Source URL (attribution)</label>
                <input id="paper-source" name="sourceUrl" type="url" className={input} placeholder="https://…" /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="solved" value="true" className="h-4 w-4 accent-brand" /> Solved paper</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="verified" value="true" className="h-4 w-4 accent-brand" /> Verified against source</label>
              <div><label className={label} htmlFor="paper-file">PDF file</label>
                <input id="paper-file" name="paperFile" type="file" accept="application/pdf" className={input} required /></div>
              <button className={btnPrimary}>Upload as draft</button>
            </form>
          </Card>

          {ads && (
            <Card>
              <h2 className="flex items-center gap-2 font-bold text-navy"><Megaphone size={17} className="text-brand" aria-hidden /> Advertisement manager</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">Ads render only when enabled here <em>and</em> a publisher ID is configured. Exam and typing pages are always excluded.</p>
              <label className="mt-4 flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={Boolean(ads.enabled)} onChange={e => setAds({ ...ads, enabled: e.target.checked })} className="h-4 w-4 accent-brand" /> Enable ad placements
              </label>
              {Object.keys(ads.placements || { homepage: '', jobs: '', subjects: '', articles: '', pastPapers: '', results: '' }).map(k => (
                <div key={k} className="mt-3">
                  <label className={label} htmlFor={`ad-${k}`}>{k} slot ID</label>
                  <input id={`ad-${k}`} className={input} value={ads.placements?.[k] || ''}
                    onChange={e => setAds({ ...ads, placements: { ...ads.placements, [k]: e.target.value } })} placeholder="AdSense slot ID" />
                </div>
              ))}
              <button onClick={async () => { try { setAds(await apiClient('/admin/ads', { method: 'PUT', body: JSON.stringify(ads) })); setMessage('Ad settings saved.'); } catch (e: any) { setError(e.message); } }}
                className={`${btnPrimary} mt-4`}>Save ad settings</button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
