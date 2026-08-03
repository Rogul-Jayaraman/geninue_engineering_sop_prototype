import { useMemo, useState } from 'react'
import { ArrowRight, Boxes, Copy, Download, Eye, MoreHorizontal, Pencil, Play, Plus, Search } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import type { WorkItem } from '../data/mockData'
import { STAGES } from '../data/mockData'
import { isOverdue } from '../services/workflowService'
import { EmptyState, PriorityBadge, StatusBadge, fmtDate, fmtINR, initials } from '../ui'

const STATUS_PILLS = ['all', 'Draft', 'In Progress', 'Waiting Approval', 'Approved', 'Completed', 'Rework', 'On Hold'] as const

export default function ModulePage({ items, title, blurb }: { items: WorkItem[]; title: string; blurb: string }) {
  const { key = '' } = useParams()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [moreId, setMoreId] = useState('')
  const stage = STAGES.find(s => s.key === key) || STAGES[0]
  const rows = useMemo(() => items.filter(x => x.stageIndex === stage.seq
    && (statusFilter === 'all' || x.status === statusFilter)
    && (x.id + x.project + x.customer + x.contact + x.owner).toLowerCase().includes(search.toLowerCase())), [items, stage.seq, statusFilter, search])

  const open = (r: WorkItem, mode?: string) => navigate(`/list/${key}/${r.id}${mode ? `?mode=${mode}` : ''}`)
  const copyId = async (r: WorkItem) => { try { await navigator.clipboard.writeText(r.id) } catch { /* noop */ } }
  const exportCsv = () => {
    const head = 'ID,Project,Customer,Stage,Status,Value,Qty,Due,Owner,Iteration'
    const body = rows.map(r => [r.id, `"${r.project}"`, `"${r.customer}"`, STAGES[r.stageIndex].name, r.status, r.value, r.qty, r.slaDue, r.owner, r.iteration].join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([head + '\n' + body], { type: 'text/csv' }))
    a.download = `${stage.key}-list.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }

  return <section className="mx-auto max-w-[1520px]">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">{stage.seq + 1}. {stage.group}</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">{title}</h1><p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">{blurb}</p></div>
      {rows.length > 0 && (() => { const od = rows.filter(r => isOverdue(r)).length; const rw = rows.filter(r => r.status === 'Rework' || r.status === 'Returned').length; return <div className="flex flex-wrap items-center gap-1.5">{od > 0 && <span className="rounded-lg bg-danger-soft px-2.5 py-1.5 text-[10.5px] font-bold text-danger">{od} overdue</span>}{rw > 0 && <span className="rounded-lg bg-warning-soft px-2.5 py-1.5 text-[10.5px] font-bold text-warning">{rw} rework</span>}<span className="rounded-lg bg-brand-100 px-2.5 py-1.5 text-[10.5px] font-bold text-brand-500">{rows.length} record{rows.length === 1 ? '' : 's'}</span><button className="primary-btn" onClick={() => navigate(`/create/${key}`)}><Plus size={15} /> New {title.replace(/s$/, '')}</button></div> })()}
      {rows.length === 0 && <button className="primary-btn" onClick={() => navigate(`/create/${key}`)}><Plus size={15} /> New {title.replace(/s$/, '')}</button>}
    </div>
    <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full max-w-[340px]"><Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()} — customer, project, owner…`} className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-[13px] text-body outline-none transition placeholder:text-muted/70 focus:border-brand-300 focus:ring-3 focus:ring-brand-100" /></div>
      <div className="flex flex-wrap items-center gap-1">{STATUS_PILLS.map(s => <button key={s} className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${statusFilter === s ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong bg-surface text-muted hover:border-brand-300 hover:text-brand-500'}`} onClick={() => setStatusFilter(s)}>{s === 'all' ? 'Any status' : s}</button>)}</div>
      <div className="flex-none"><button className="secondary-btn" onClick={exportCsv}><Download size={16} /> Export</button></div>
    </div>

    <section className="rounded-card border border-line bg-surface shadow-card"><div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4"><span className="text-sm font-bold text-ink">{rows.length} {title.toLowerCase()} at {stage.name}</span><button className="ghost-btn">Sort: SLA due <ArrowRight size={14} className="rotate-90" /></button></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[12px]">
        <thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['ID / Customer', 'Project', 'Status', 'SLA due', 'Owner', 'Qty', 'Value', 'Priority', 'Iter.', 'Actions'].map(th => <th key={th} className="px-4 py-2.5 font-semibold">{th}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.id} onClick={() => open(r)} className="cursor-pointer border-b border-line-soft transition last:border-0 hover:bg-soft">
          <td className="px-4 py-3"><div className="flex items-center gap-2.5"><div className="company-logo">{initials(r.customer)}</div><div><strong className="block text-[12px] font-semibold text-ink">{r.id}</strong><span className="block text-[10px] text-faint">{r.customer}</span></div></div></td>
          <td className="px-4 py-3 font-medium text-body">{r.project}</td>
          <td className="px-4 py-3"><StatusBadge status={r.status} overdue={isOverdue(r)} /></td>
          <td className={`px-4 py-3 ${isOverdue(r) ? 'font-semibold text-danger' : 'text-muted'}`}>{fmtDate(r.slaDue)}</td>
          <td className="px-4 py-3 text-body">{r.owner}</td>
          <td className="px-4 py-3 text-body">{r.qty}</td>
          <td className="px-4 py-3 font-semibold text-ink">{fmtINR(r.value)}</td>
          <td className="px-4 py-3"><PriorityBadge priority={r.priority} /></td>
          <td className="px-4 py-3">{r.iteration > 1 ? <span className="rounded-md bg-warning-soft px-1.5 py-0.5 text-[10px] font-bold text-warning">{r.iteration}×</span> : <span className="text-faint">—</span>}</td>
          <td className="px-4 py-3"><div className="flex items-center gap-0.5">
            <button title="View details" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); open(r) }}><Eye size={15} /></button>
            <button title="Edit record" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); open(r, 'edit') }}><Pencil size={15} /></button>
            <button title="Continue workflow" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); open(r) }}><Play size={15} /></button>
            <div className="row-more"><button title="More" className="icon-btn h-8 w-8" onClick={e => { e.stopPropagation(); setMoreId(moreId === r.id ? '' : r.id) }}><MoreHorizontal size={15} /></button>
              {moreId === r.id && <div className="dd-menu row-dd"><button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-body transition hover:bg-hover hover:text-brand-500" onClick={() => { copyId(r); setMoreId('') }}><Copy size={14} /> Copy record ID</button><button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-body transition hover:bg-hover hover:text-brand-500" onClick={() => { setMoreId(''); open(r) }}><Eye size={14} /> View full record</button></div>}
            </div>
          </div></td>
        </tr>)}</tbody></table>
        {!rows.length && <EmptyState icon={<Boxes size={20} />} title="No records at this stage" sub="Records land here when the previous department approves — approve upstream to move the pipeline." />}
      </div>
    </section>
  </section>
}
