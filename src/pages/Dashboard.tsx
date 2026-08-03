import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Boxes, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Factory, RefreshCcw, Search, Timer, Workflow } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { WorkItem } from '../data/mockData'
import { KIND_LABEL, STAGES } from '../data/mockData'
import { isOverdue } from '../services/workflowService'
import { StatusBadge, fmtDate, fmtDateTime, fmtINR, initials, todayLabel } from '../ui'

export default function Dashboard({ items }: { items: WorkItem[] }) {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const onFilter = (f: string) => navigate(`/jobs?filter=${f}`)
  const goStage = (key: string) => navigate(`/list/${key}`)
  const goSearch = (s: string) => navigate(`/jobs?search=${encodeURIComponent(s)}`)
  const openAny = (r: WorkItem) => navigate(`${r.kind === 'job' ? '/jobs' : `/list/${STAGES[r.stageIndex].key}`}/${r.id}`)
  const jobs = useMemo(() => items.filter(i => i.kind === 'job'), [items])
  const inProgress = jobs.filter(j => j.status === 'In Progress').length
  const pendingApproval = items.filter(i => i.status === 'Waiting Approval').length
  const delayed = items.filter(i => isOverdue(i))
  const returned = items.filter(i => i.status === 'Rework' || i.status === 'Returned')
  const completed = jobs.filter(j => j.status === 'Completed').length
  const today = new Date().toDateString()
  const todayActivities = items.flatMap(i => i.audit.filter(a => new Date(a.at).toDateString() === today).map(a => ({ item: i, e: a }))).slice(0, 8)
  const active = items.filter(i => i.status !== 'Completed' && i.status !== 'Cancelled' && i.status !== 'Rejected')
  const stageCounts = STAGES.map(s => active.filter(i => i.stageIndex === s.seq).length)
  const maxCount = Math.max(...stageCounts, 1)
  const deptLoad = [...new Set(STAGES.map(s => s.group))].map(g => ({ group: g, count: active.filter(i => STAGES[i.stageIndex].group === g).length }))
  const maxDept = Math.max(...deptLoad.map(x => x.count), 1)
  const upcoming = jobs.filter(j => j.status !== 'Completed' && !isOverdue(j) && new Date(j.slaDue).getTime() < Date.now() + 7 * 86400000).slice(0, 5)
  const recent = [...items].sort((a, b) => new Date(b.stageEnteredAt).getTime() - new Date(a.stageEnteredAt).getTime()).slice(0, 6)
  const focusCard = 'rounded-card border border-line bg-surface p-5 shadow-card'
  const focusHead = 'mb-3 flex items-start justify-between gap-3'
  const focusTitle = 'text-sm font-bold text-ink'
  const focusSub = 'mt-1 text-xs text-muted'
  const focusItem = 'flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-hover'
  const focusIcon = 'grid h-9 w-9 flex-none place-items-center rounded-lg bg-brand-100 text-brand-500'
  const empty = (title: string, sub: string) => <div className="px-2 py-6 text-center"><div className="mx-auto mb-2.5 grid h-11 w-11 place-items-center rounded-xl bg-success-soft text-success"><CheckCircle2 size={20} /></div><strong className="block text-[13px] font-semibold text-ink">{title}</strong><p className="mt-0.5 text-xs text-muted">{sub}</p></div>
  return <section className="mx-auto max-w-[1520px]">
    <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">{todayLabel()}</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">Good morning, Rohan</h1><p className="mt-1.5 text-[13.5px] text-muted">End-to-end SOP tracking across commercial and production.</p></div>
      <div className="flex w-full max-w-[460px] items-center gap-2 lg:w-auto lg:flex-none"><div className="relative flex-1"><Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && goSearch(q)} placeholder="Quick search — job, RFQ, customer, part…" className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-[13px] text-body outline-none transition placeholder:text-muted/70 focus:border-brand-300 focus:ring-3 focus:ring-brand-100" /></div><button className="primary-btn" onClick={() => goSearch(q)}>Search</button></div>
    </div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <Metric icon={<Factory size={18} />} label="Jobs in progress" value={String(inProgress)} trend="active in production" onClick={() => onFilter('inprogress')} />
      <Metric icon={<ClipboardList size={18} />} label="Pending approval" value={String(pendingApproval)} trend="across all stages" violet onClick={() => onFilter('approval')} />
      <Metric icon={<AlertTriangle size={18} />} label="Delayed jobs" value={String(delayed.length)} trend={delayed.length ? 'action required' : 'on schedule'} red={delayed.length > 0} onClick={() => onFilter('delayed')} />
      <Metric icon={<RefreshCcw size={18} />} label="Returned / rework" value={String(returned.length)} trend="iteration raised" orange={returned.length > 0} onClick={() => onFilter('returned')} />
      <Metric icon={<CheckCircle2 size={18} />} label="Completed jobs" value={String(completed)} trend="dispatched this month" onClick={() => onFilter('completed')} />
      <Metric icon={<CalendarDays size={18} />} label="Today's activities" value={String(todayActivities.length)} trend="audit entries today" onClick={() => onFilter('recent')} />
    </div>
    <div className="mb-5 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <section className="rounded-card border border-line bg-surface p-5 shadow-card"><div className="mb-4"><h3 className={focusTitle}>Workflow funnel</h3><p className="mt-1 text-xs text-muted">Active records by SOP stage — current workflow status</p></div>
        <div className="pipeline">{STAGES.map((s, i) => <button key={s.key} className="stage-btn" onClick={() => goStage(s.key)}><div className="mb-1.5 flex items-center justify-between gap-2"><span className="text-[11.5px] font-medium text-body"><em className="not-italic text-[10px] font-bold text-faint">{s.seq + 1}.</em> {s.name} <em className="not-italic text-[10px] text-muted">· {s.group}</em></span><b className="text-[11px] font-bold text-ink">{stageCounts[i]}</b></div><div className="bar"><i className={s.key === 'mfgplan' ? 'purple' : stageCounts[i] ? 'lavender' : 'grey'} style={{ width: `${Math.max(6, (stageCounts[i] / maxCount) * 100)}%` }} /></div></button>)}</div>
      </section>
      <div className="grid gap-4">
        <section className={focusCard}><div className={focusHead}><div><h3 className={focusTitle}>Department load</h3><p className={focusSub}>Active records per department</p></div><Boxes size={17} className="card-head-icon" /></div>
          <div className="dept-load">{deptLoad.map(d => <button key={d.group} className="dept-load-row" onClick={() => onFilter(`dept:${d.group}`)}><span className="text-[11.5px] font-medium text-body">{d.group}</span><div className="load-bar"><i style={{ width: `${Math.max(6, (d.count / maxDept) * 100)}%` }} /></div><b className="text-[11px] font-bold text-ink">{d.count}</b></button>)}</div>
        </section>
        <section className={focusCard}><div className={focusHead}><div><h3 className={focusTitle}>Upcoming deadlines</h3><p className={focusSub}>SLA due within 7 days</p></div><Timer size={17} className="card-head-icon" /></div>
          {upcoming.length ? upcoming.map(j => <div className={focusItem} key={j.id} onClick={() => openAny(j)}><div className={focusIcon}><Timer size={17} /></div><div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-ink">{j.id} · {j.project}</strong><span className="block truncate text-[10.5px] text-muted">{STAGES[j.stageIndex].name} · due {fmtDate(j.slaDue)}</span></div><ChevronRight size={17} className="text-faint" /></div>) : empty('All on track', 'Nothing due in the next 7 days.')}
        </section>
      </div>
    </div>
    <div className="mb-5 grid gap-4 lg:grid-cols-2">
      <section className={focusCard}><div className={focusHead}><div><h3 className={focusTitle}>Recent activities</h3><p className={focusSub}>Latest stage changes</p></div><Workflow size={17} className="card-head-icon" /></div>
        {recent.map(item => <div className={focusItem} key={item.id} onClick={() => openAny(item)}><div className={focusIcon}><Workflow size={17} /></div><div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-ink">{item.id}</strong><span className="block truncate text-[10.5px] text-muted">now at {STAGES[item.stageIndex].name}</span></div><ChevronRight size={17} className="text-faint" /></div>)}
      </section>
      <section className={focusCard}><div className={focusHead}><div><h3 className={focusTitle}>Today's activities</h3><p className={focusSub}>Audit trail entries recorded today</p></div><CalendarDays size={17} className="card-head-icon" /></div>
        {todayActivities.length ? todayActivities.map(({ item, e }, i) => <div className={focusItem} key={`${item.id}-${i}`}><div className={focusIcon}><ClipboardList size={17} /></div><div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-ink">{item.id} — {e.action}</strong><span className="block truncate text-[10.5px] text-muted">{e.stage} · {e.by} · {fmtDateTime(e.at)}</span></div></div>) : empty('Quiet day', 'No audit entries recorded yet today.')}
      </section>
    </div>
    <section className="rounded-card border border-line bg-surface shadow-card"><div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4"><span className="text-sm font-bold text-ink">Across the pipeline</span><button className="ghost-btn">Live from mock engine <ArrowRight size={14} /></button></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[12px]">
        <thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['ID', 'Type', 'Project', 'Customer', 'Stage', 'Status', 'Value', 'Due', ''].map(h => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{items.slice(0, 8).map(r => <tr key={r.id} className="cursor-pointer border-b border-line-soft transition last:border-0 hover:bg-soft" onClick={() => openAny(r)}><td className="px-4 py-3"><div className="flex items-center gap-2.5"><div className="company-logo">{initials(r.project)}</div><div><strong className="block text-[12px] font-semibold text-ink">{r.id}</strong><span className="block text-[10px] text-faint">{KIND_LABEL[r.kind]}</span></div></div></td><td className="px-4 py-3 text-muted">{KIND_LABEL[r.kind]}</td><td className="px-4 py-3 font-medium text-body">{r.project}</td><td className="px-4 py-3 text-muted">{r.customer}</td><td className="px-4 py-3 font-medium text-body">{STAGES[r.stageIndex].name}</td><td className="px-4 py-3"><StatusBadge status={r.status} overdue={isOverdue(r)} /></td><td className="px-4 py-3 font-semibold text-ink">{fmtINR(r.value)}</td><td className={`px-4 py-3 ${isOverdue(r) ? 'font-semibold text-danger' : 'text-muted'}`}>{fmtDate(r.slaDue)}</td><td className="px-4 py-3 text-faint"><ChevronRight size={16} /></td></tr>)}</tbody>
      </table></div>
    </section>
  </section>
}

function Metric({ icon, label, value, trend, violet, red, orange, onClick }: { icon: React.ReactNode; label: string; value: string; trend: string; violet?: boolean; red?: boolean; orange?: boolean; onClick: () => void }) {
  const tone = red ? 'bg-danger-soft text-danger' : orange ? 'bg-warning-soft text-warning' : 'bg-brand-100 text-brand-500'
  return <button className={`rounded-card border bg-surface p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop ${red ? 'border-danger-line' : orange ? 'border-warning-line' : 'border-line'}`} onClick={onClick}>
    <div className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</div><div><span className="block text-[11px] font-medium text-muted">{label}</span><strong className="block text-xl font-extrabold text-ink">{value}</strong><small className="block text-[10.5px] text-faint">{trend}</small></div>
  </button>
}
