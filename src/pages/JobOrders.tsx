import { useEffect, useMemo, useState } from 'react'
import { Boxes, CheckCircle2, Clock, Download, Eye, Pencil, Search, ShieldCheck, Timer, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { WorkItem } from '../data/mockData'
import { KIND_STAGES, STAGES } from '../data/mockData'
import { isOverdue } from '../services/workflowService'
import { EmptyState, IterBadge, PriorityBadge, ProgressBar, StatusBadge, fmtDate, fmtINR, initials } from '../ui'

export type JobsFilter = 'inprogress' | 'approval' | 'delayed' | 'returned' | 'completed' | 'upcoming' | 'recent' | '' | `search:${string}` | `dept:${string}`

const FILTER_LABELS: Record<string, string> = { inprogress: 'In progress', approval: 'Pending approval', delayed: 'Delayed', returned: 'Returned / rework', completed: 'Completed', upcoming: 'Due in 7 days', recent: 'Recently entered' }

export default function JobOrders({ items, preset, onOpen }: { items: WorkItem[]; preset: JobsFilter; onOpen: (i: WorkItem) => void }) {
  const jobs = useMemo(() => items.filter(i => i.kind === 'job'), [items])
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string>(preset)
  const [group, setGroup] = useState('all')
  const [owner, setOwner] = useState('all')
  const [stage, setStage] = useState('all')
  const [priority, setPriority] = useState('all')
  useEffect(() => {
    if (preset.startsWith('dept:')) { setGroup(preset.slice(5)); setStatus('') }
    else if (preset.startsWith('search:')) { setSearch(preset.slice(7)); setStatus('') }
    else setStatus(preset)
  }, [preset])

  const owners = [...new Set(jobs.map(j => j.owner))].sort()
  const groups = [...new Set(STAGES.map(s => s.group))]
  const active = jobs.filter(j => j.status !== 'Completed' && j.status !== 'Cancelled')
  const overdue = jobs.filter(isOverdue)
  const pendingApproval = jobs.filter(j => j.status === 'Waiting Approval')
  const completed = jobs.filter(j => j.status === 'Completed')
  const openValue = active.reduce((s, j) => s + j.value, 0)

  const rows = useMemo(() => jobs.filter(j => {
    const g = STAGES[j.stageIndex].group
    if (group !== 'all' && g !== group) return false
    if (owner !== 'all' && j.owner !== owner) return false
    if (stage !== 'all' && STAGES[j.stageIndex].name !== stage) return false
    if (priority !== 'all' && j.priority !== priority) return false
    const q = search.toLowerCase()
    if (q && !(j.id + j.project + j.customer + j.contact + j.owner).toLowerCase().includes(q)) return false
    if (status === 'inprogress') return j.status === 'In Progress'
    if (status === 'approval') return j.status === 'Waiting Approval'
    if (status === 'delayed') return isOverdue(j)
    if (status === 'returned') return j.status === 'Rework' || j.status === 'Returned'
    if (status === 'completed') return j.status === 'Completed'
    if (status === 'upcoming') return !isOverdue(j) && new Date(j.slaDue).getTime() < Date.now() + 7 * 86400000
    return true
  }), [jobs, search, status, group, owner, stage, priority])

  const prog = (j: WorkItem) => {
    if (j.status === 'Completed') return 100
    const ks = KIND_STAGES[j.kind]
    return Math.min(100, Math.round((ks.indexOf(j.stageIndex) / (ks.length - 1)) * 100))
  }
  const exportCsv = () => {
    const head = 'Job,Project,Customer,Stage,Status,Owner,Priority,Iteration,Due,Progress,Value,Created'
    const body = rows.map(r => [r.id, `"${r.project}"`, `"${r.customer}"`, STAGES[r.stageIndex].name, r.status, r.owner, r.priority, r.iteration, r.slaDue, prog(r), r.value, r.startedAt].join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([head + '\n' + body], { type: 'text/csv' }))
    a.download = 'job-orders.csv'
    a.click(); URL.revokeObjectURL(a.href)
  }

  const stat = (icon: React.ReactNode, label: string, value: string, sub: string, red?: boolean) => (
    <div className={`flex items-center gap-3 rounded-card border bg-surface p-4 shadow-card ${red ? 'border-danger-line' : 'border-line'}`}>
      <div className={`grid h-10 w-10 flex-none place-items-center rounded-xl ${red ? 'bg-danger-soft text-danger' : 'bg-brand-100 text-brand-500'}`}>{icon}</div>
      <div className="min-w-0"><span className="block text-[10.5px] font-medium uppercase tracking-[0.06em] text-faint">{label}</span><strong className="block truncate text-lg font-extrabold text-ink">{value}</strong><span className="block truncate text-[10.5px] text-muted">{sub}</span></div>
    </div>
  )
  const selCls = 'h-10 rounded-xl border border-line-strong bg-surface px-3 text-[12px] text-body outline-none transition focus:border-brand-300 focus:ring-3 focus:ring-brand-100'
  const pillCls = (on: boolean) => `rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${on ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong bg-surface text-muted hover:border-brand-300 hover:text-brand-500'}`

  return <section className="mx-auto max-w-[1520px]">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">Production control</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">Job Orders</h1><p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">{jobs.length} job orders · {active.length} active across the SOP pipeline, from drawing release to dispatch.</p></div>
      <button className="secondary-btn" onClick={exportCsv}><Download size={16} /> Export CSV</button>
    </div>

    <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
      {stat(<Clock size={18} />, 'Active jobs', String(active.length), `${openValue > 0 ? fmtINR(openValue) + ' in pipeline' : 'no open value'}`, false)}
      {stat(<ShieldCheck size={18} />, 'Pending approval', String(pendingApproval.length), 'waiting at current stage', false)}
      {stat(<Timer size={18} />, 'Delayed', String(overdue.length), overdue.length ? 'past SLA due date' : 'all on schedule', overdue.length > 0)}
      {stat(<CheckCircle2 size={18} />, 'Completed', String(completed.length), 'dispatched jobs', false)}
      {stat(<XCircle size={18} />, 'Rework / returned', String(jobs.filter(j => j.status === 'Rework' || j.status === 'Returned').length), 'iteration raised', false)}
    </div>

    <div className="mb-4 grid gap-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full max-w-[320px]"><Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search job, customer, project, owner…" className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-[13px] text-body outline-none transition placeholder:text-muted/70 focus:border-brand-300 focus:ring-3 focus:ring-brand-100" /></div>
        <select className={selCls} value={stage} onChange={e => setStage(e.target.value)}><option value="all">All stages</option>{STAGES.slice(4).map(s => <option key={s.key} value={s.name}>{s.name}</option>)}</select>
        <select className={selCls} value={group} onChange={e => setGroup(e.target.value)}><option value="all">All departments</option>{groups.map(g => <option key={g} value={g}>{g}</option>)}</select>
        <select className={selCls} value={owner} onChange={e => setOwner(e.target.value)}><option value="all">All owners</option>{owners.map(o => <option key={o} value={o}>{o}</option>)}</select>
        <select className={selCls} value={priority} onChange={e => setPriority(e.target.value)}><option value="all">Any priority</option><option>High</option><option>Medium</option><option>Low</option></select>
      </div>
      <div className="flex flex-wrap items-center gap-1">{Object.entries(FILTER_LABELS).map(([k, l]) => <button key={k} className={pillCls(status === k)} onClick={() => setStatus(status === k ? '' : k)}>{l}</button>)}</div>
    </div>

    <section className="rounded-card border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4"><span className="text-sm font-bold text-ink">{rows.length} job order{rows.length === 1 ? '' : 's'}</span>{preset && <span className="rounded-lg bg-brand-100 px-2.5 py-1.5 text-[10.5px] font-bold text-brand-500">{FILTER_LABELS[preset] || preset}</span>}</div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[12px]">
        <thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Job / Project', 'Stage', 'Owner', 'Priority', 'Status', 'Iter.', 'Due date', 'Progress', 'Value', ''].map(th => <th key={th} className="px-4 py-2.5 font-semibold">{th}</th>)}</tr></thead>
        <tbody>{rows.map(j => <tr key={j.id} onClick={() => onOpen(j)} className="cursor-pointer border-b border-line-soft transition last:border-0 hover:bg-soft">
          <td className="px-4 py-3"><div className="flex items-center gap-2.5"><div className="company-logo">{initials(j.customer)}</div><div><strong className="block text-[12px] font-semibold text-ink">{j.id}</strong><span className="block max-w-[240px] truncate text-[10.5px] text-faint">{j.project} · {j.customer}</span></div></div></td>
          <td className="px-4 py-3 font-medium text-body">{STAGES[j.stageIndex].name}</td>
          <td className="px-4 py-3 text-body">{j.owner}</td>
          <td className="px-4 py-3"><PriorityBadge priority={j.priority} /></td>
          <td className="px-4 py-3"><StatusBadge status={j.status} overdue={isOverdue(j)} /></td>
          <td className="px-4 py-3">{j.iteration > 1 ? <IterBadge iteration={j.iteration} /> : <span className="text-faint">—</span>}</td>
          <td className={`px-4 py-3 ${isOverdue(j) ? 'font-semibold text-danger' : 'text-muted'}`}>{fmtDate(j.slaDue)}</td>
          <td className="px-4 py-3"><div className="flex w-[110px] items-center gap-2"><ProgressBar width={prog(j)} /><small className="text-[10px] font-semibold text-muted">{prog(j)}%</small></div></td>
          <td className="px-4 py-3 font-semibold text-ink">{fmtINR(j.value)}</td>
          <td className="px-4 py-3"><div className="flex items-center gap-0.5">
            <button title="View details" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); navigate(`/jobs/${j.id}`) }}><Eye size={15} /></button>
            <button title="Edit record" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); navigate(`/jobs/${j.id}?mode=edit`) }}><Pencil size={15} /></button>
          </div></td>
        </tr>)}</tbody></table>
        {!rows.length && <EmptyState icon={<Boxes size={20} />} title="No job orders match" sub="Adjust filters or search — every approved PO generates a Job Order." />}
      </div>
    </section>
  </section>
}
