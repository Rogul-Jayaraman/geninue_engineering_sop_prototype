import { useMemo } from 'react'
import { AlertTriangle, BarChart3, Clock, RefreshCcw } from 'lucide-react'
import type { WorkItem } from '../data/mockData'
import { STAGES } from '../data/mockData'
import { isOverdue } from '../services/workflowService'
import { StatusBadge, fmtDate, fmtINR } from '../ui'

export default function Reports({ items, onOpen }: { items: WorkItem[]; onOpen: (i: WorkItem) => void }) {
  const jobs = useMemo(() => items.filter(i => i.kind === 'job'), [items])
  const active = jobs.filter(j => j.status !== 'Completed' && j.status !== 'Cancelled')
  const completed = jobs.filter(j => j.status === 'Completed')
  const deptLoad = STAGES.map(s => {
    const at = active.filter(j => j.stageIndex === s.seq)
    return { stage: s, total: at.length, overdue: at.filter(a => isOverdue(a)).length, rework: at.filter(a => a.status === 'Rework' || a.status === 'Returned').length }
  })
  const plannedSla = STAGES.slice(4).reduce((n, s) => n + s.slaDays, 0)
  const cycle = completed.map(j => ({ job: j, days: Math.max(1, Math.round((new Date(j.completedAt!).getTime() - new Date(j.startedAt).getTime()) / 86400000)) }))
  const avgDays = cycle.length ? Math.round(cycle.reduce((n, c) => n + c.days, 0) / cycle.length) : 0
  const delayed = jobs.filter(j => j.status !== 'Completed' && isOverdue(j))
  const returned = jobs.filter(j => j.status === 'Rework' || j.status === 'Returned')
  const chip = (tone: string, txt: string) => <span className={`rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold ${tone}`}>{txt}</span>
  const tableCard = 'rounded-card border border-line bg-surface shadow-card'
  const tableTitle = 'flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4'
  const titleSpan = 'inline-flex items-center gap-2 text-sm font-bold text-ink'
  const th = 'px-4 py-2.5 font-semibold'
  const cell = 'px-4 py-3'
  return <section className="mx-auto max-w-[1520px]">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">Management view</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">Reports</h1><p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">Department load, cycle performance and pipeline health — generated live from the mock engine.</p></div>
      <div className="flex flex-wrap items-center gap-1.5">{chip('bg-brand-100 text-brand-500', `${completed.length} completed`)}{chip('bg-warning-soft text-warning', `${avgDays} avg cycle days`)}{chip('bg-danger-soft text-danger', `${delayed.length} delayed`)}</div>
    </div>
    <section className={`${tableCard} mb-4`}><div className={tableTitle}><span className={titleSpan}><BarChart3 size={15} className="text-brand-accent" /> Department load — active jobs per SOP stage</span></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[12px]"><thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Department', 'Stage', 'Active', 'Overdue', 'Rework', 'Load'].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{deptLoad.map(({ stage, total, overdue, rework }) => <tr key={stage.key} className="border-b border-line-soft last:border-0"><td className={`${cell} font-medium text-body`}>{stage.group}</td><td className={cell}>{stage.name}</td><td className={cell}>{total}</td><td className={`${cell} ${overdue ? 'cell-red' : ''}`}>{overdue || '—'}</td><td className={`${cell} ${rework ? 'cell-orange' : ''}`}>{rework || '—'}</td><td className={`${cell} w-[160px]`}><div className="load-bar"><i style={{ width: `${Math.min(100, total * 10)}%` }} /></div></td></tr>)}</tbody></table></div>
    </section>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={tableCard}><div className={tableTitle}><span className={titleSpan}><Clock size={15} className="text-brand-accent" /> Cycle performance — completed jobs</span><button className="ghost-btn">Planned SOP SLA: {plannedSla} days</button></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-[12px]"><thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Job', 'Customer', 'Value', 'Started', 'Completed', 'Actual days'].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{cycle.slice(-10).reverse().map(c => <tr key={c.job.id} onClick={() => onOpen(c.job)} className="cursor-pointer border-b border-line-soft transition last:border-0 hover:bg-soft"><td className={`${cell} font-medium text-body`}>{c.job.id}</td><td className={cell}>{c.job.customer}</td><td className={`${cell} font-semibold text-ink`}>{fmtINR(c.job.value)}</td><td className={cell}>{fmtDate(c.job.startedAt)}</td><td className={cell}>{fmtDate(c.job.completedAt!)}</td><td className={cell}><b className={c.days > plannedSla / 13 * 2 ? 'cell-red' : 'cell-green'}>{c.days}d</b></td></tr>)}</tbody></table></div>
      </section>
      <section className={tableCard}><div className={tableTitle}><span className={titleSpan}><AlertTriangle size={15} className="text-danger" /> Attention — delayed & returned</span></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-[12px]"><thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Job', 'Stage', 'Status', 'Iter.', 'Due'].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{[...delayed, ...returned].slice(0, 12).map(j => <tr key={j.id} onClick={() => onOpen(j)} className="cursor-pointer border-b border-line-soft transition last:border-0 hover:bg-soft"><td className={`${cell} font-medium text-body`}>{j.id}</td><td className={cell}>{STAGES[j.stageIndex].name}</td><td className={cell}><StatusBadge status={j.status} overdue={isOverdue(j)} /></td><td className={cell}>{j.iteration > 1 ? j.iteration : '—'}</td><td className={cell}>{fmtDate(j.slaDue)}</td></tr>)}
            {!delayed.length && !returned.length && <tr><td colSpan={5} className={`${cell} text-center`}><span className="cell-green inline-flex items-center gap-1.5"><RefreshCcw size={13} /> All clear — nothing delayed or returned.</span></td></tr>}</tbody></table></div>
      </section>
    </div>
  </section>
}
