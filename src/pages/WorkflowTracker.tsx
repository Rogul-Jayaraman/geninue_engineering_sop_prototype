import { useMemo, useState } from 'react'
import { Check, ChevronRight, Eye } from 'lucide-react'
import type { WorkItem } from '../data/mockData'
import { KIND_STAGES, STAGES, USERS } from '../data/mockData'
import { isOverdue, stageState } from '../services/workflowService'
import { EmptyState, StatusBadge, fmtDate, initials } from '../ui'

export default function WorkflowTracker({ items, onOpen }: { items: WorkItem[]; onOpen: (i: WorkItem) => void }) {
  const jobs = useMemo(() => items.filter(i => i.kind === 'job' && i.status !== 'Cancelled' && i.status !== 'Rejected'), [items])
  const [selectedId, setSelectedId] = useState(jobs[0]?.id || '')
  const job = jobs.find(j => j.id === selectedId) || jobs[0]
  if (!job) return <section className="mx-auto max-w-[1200px]"><EmptyState icon={<Eye size={20} />} title="No jobs to track" sub="Approve a PO to generate the first Job Order." /></section>
  const dueDays = Math.ceil((new Date(job.slaDue).getTime() - Date.now()) / 86400000)
  const ks = KIND_STAGES[job.kind]
  const chip = (tone: string, txt: string) => <span className={`rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold ${tone}`}>{txt}</span>
  return <section className="mx-auto max-w-[1400px]">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">Read-only · tracking only</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">Workflow Tracker</h1><p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">The entire SOP lifecycle for one Job Order — completed, current, pending, rejected and overdue.</p></div>
      <div className="flex flex-wrap items-center gap-1.5">{chip('bg-brand-100 text-brand-500', `iteration ${job.iteration}`)}{chip('bg-warning-soft text-warning', `owner ${job.owner}`)}{chip(isOverdue(job) ? 'bg-danger-soft text-danger' : 'bg-info-soft text-info', isOverdue(job) ? 'overdue' : `${dueDays}d to SLA`)}</div>
    </div>
    <section className="mb-4 rounded-card border border-line bg-surface shadow-card"><div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4"><span className="text-sm font-bold text-ink">Select a Job Order</span></div>
      <div className="tracker-jobs p-4">{jobs.slice(0, 12).map(j => <button key={j.id} className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition ${j.id === job.id ? 'border-brand-500 bg-brand-50' : 'border-line-soft hover:bg-soft'}`} onClick={() => setSelectedId(j.id)}><div className="company-logo">{initials(j.customer)}</div><div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-ink">{j.id}</strong><span className="block truncate text-[10px] text-muted">{j.project} · {STAGES[j.stageIndex].name}</span></div><StatusBadge status={j.status} overdue={isOverdue(j)} /><ChevronRight size={14} className="text-faint" /></button>)}</div>
    </section>
    <div className="grid items-start gap-4 lg:grid-cols-[1.8fr_1fr]">
      <section className="rounded-card border border-line bg-surface p-5 shadow-card"><div className="mb-4"><h3 className="text-sm font-bold text-ink">SOP timeline — {job.id}</h3><p className="mt-1 text-xs text-muted">{STAGES[job.stageIndex].group} owns the job · next: {job.stageIndex < ks[ks.length - 1] ? STAGES[job.stageIndex + 1].name : 'process complete'}</p></div>
        <div className="wf-steps">{ks.map((si, i) => { const s = STAGES[si]; const st = stageState(job, si); const owner = si === job.stageIndex ? job.owner : USERS.find(u => u.role === s.role)?.name || '—'; return <div key={s.key} className={`wf-step ${st}`}><div className="wf-node"><span>{st === 'done' ? <Check size={14} /> : <b>{s.seq + 1}</b>}</span>{i < ks.length - 1 && <i className="wf-line" />}</div><div className="wf-body"><strong>{s.name} <em>{s.slaDays}d SLA</em></strong><span>{s.group} · {s.role} · owner {owner}</span>{si === job.stageIndex && <div className="wf-current-meta"><StatusBadge status={job.status} overdue={isOverdue(job)} /><span className={`text-[11px] font-semibold ${isOverdue(job) ? 'text-danger' : 'text-muted'}`}>{isOverdue(job) ? `overdue since ${fmtDate(job.slaDue)}` : `due ${fmtDate(job.slaDue)} (${dueDays}d)`}</span>{job.iteration > 1 && <span className="rounded-md bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">iteration {job.iteration}</span>}</div>}</div></div> })}</div>
      </section>
      <div className="grid gap-4">
        <section className="rounded-card border border-line bg-surface p-5 shadow-card"><div className="mb-4"><h3 className="text-sm font-bold text-ink">Job summary</h3><p className="mt-1 text-xs text-muted">Read-only snapshot</p></div>
          <div className="mb-4 flex items-center gap-3"><div className="company-logo large">{initials(job.customer)}</div><div className="min-w-0"><strong className="block text-sm font-bold text-ink">{job.id}</strong><span className="block truncate text-[11px] text-muted">{job.customer} · {job.contact}</span></div></div>
          <div className="tracker-info">{([['Project', job.project], ['Material', job.material], ['Quantity', `${job.qty} units`], ['Value', `₹ ${job.value.toLocaleString('en-IN')}`], ['Started', fmtDate(job.startedAt)], ['Entered stage', fmtDate(job.stageEnteredAt)], ['Completed', job.completedAt ? fmtDate(job.completedAt) : '—'], ['Iteration', String(job.iteration)]] as const).map(([k, v]) => <div className="grid gap-0.5 border-b border-line-soft pb-2.5" key={k}><span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-faint">{k}</span><b className="text-[12.5px] font-semibold text-ink">{v}</b></div>)}</div>
          <div className="mb-4 rounded-xl border border-line-soft bg-soft px-4 py-3 text-[11.5px] text-muted">History, approvals and documents for this job live in the Job Details screen.</div>
          <div className="flex justify-end border-t border-line-soft pt-4"><button className="primary-btn" onClick={() => onOpen(job)}>Open Job Details <ChevronRight size={14} /></button></div>
        </section>
      </div>
    </div>
  </section>
}
