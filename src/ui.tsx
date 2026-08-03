import { useState, useRef, type ReactNode } from 'react'
import { Check, Download, Eye, FileText, Plus, Send, UploadCloud, X } from 'lucide-react'
import type { Doc, WorkItem, StagePageConfig, Status, StageAction } from './data/mockData'
import { STAGE_CONFIG, STAGES } from './data/mockData'
import { isOverdue, stageButtons } from './services/workflowService'

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
export const fmtINR = (v: number) => `₹ ${v.toLocaleString('en-IN')}`
export const initials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2)
export const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '-')
export const todayLabel = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: '2-digit' }).toUpperCase()

export const slaInfo = (item: WorkItem) => {
  const stage = STAGES[item.stageIndex]
  const dueMs = new Date(item.slaDue).getTime()
  const now = Date.now()
  const remaining = Math.ceil((dueMs - now) / 86400000)
  return { stage, remaining, delayed: remaining < 0 ? -remaining : 0, overdue: isOverdue(item), dueMs }
}

export function StatusBadge({ status, overdue }: { status: Status; overdue?: boolean }) {
  return <span className={`status ${slug(status)}${overdue ? ' overdue' : ''}`}><i />{overdue ? 'Overdue' : status}</span>
}

export function PriorityBadge({ priority }: { priority: 'High' | 'Medium' | 'Low' }) {
  const dot = priority === 'High' ? 'bg-[#c87565]' : priority === 'Medium' ? 'bg-[#e0a24b]' : 'bg-[#6fbe8f]'
  return <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted"><i className={`h-[7px] w-[7px] rounded-full ${dot}`} />{priority}</span>
}

export function IterBadge({ iteration }: { iteration: number }) {
  return iteration > 1 ? <span className="inline-flex rounded-md bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">{iteration}× iteration</span> : null
}

export function Info({ label, value }: { label: string; value: string }) {
  return <div className="grid gap-1.5"><span className="text-[11px] text-muted">{label}</span><strong className="text-xs font-semibold text-body">{value}</strong></div>
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-muted">{label}</span>{children}{error && <em className="mt-1 block text-[10px] font-medium not-italic text-danger">{error}</em>}</label>
}

export function EmptyState({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return <div className="px-5 py-8 text-center"><div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-brand-100 text-brand-500">{icon}</div><strong className="block text-sm font-semibold text-ink">{title}</strong><p className="mx-auto mt-1 max-w-[420px] text-xs leading-relaxed text-muted">{sub}</p></div>
}

export function ProgressBar({ width, label }: { width: number; label?: string }) {
  return <div className="flex-1"><div className="my-2 h-[7px] overflow-hidden rounded-full bg-brand-100"><i className="block h-full rounded-full bg-brand-500 transition-all" style={{ width: `${Math.max(0, Math.min(100, width))}%` }} /></div>{label && <small className="text-[10px] text-muted">{label}</small>}</div>
}

export function SlaChip({ item }: { item: WorkItem }) {
  const s = slaInfo(item)
  if (s.overdue) return <span className="inline-flex items-center gap-1.5 rounded-lg border border-danger-line bg-danger-soft px-2.5 py-1.5 text-[11px] font-semibold text-danger"><b>{s.delayed}d delayed</b><em className="font-normal opacity-80">since {fmtDate(item.slaDue)}</em></span>
  return <span className="inline-flex items-center gap-1.5 rounded-lg border border-success-line bg-success-soft px-2.5 py-1.5 text-[11px] font-semibold text-success"><b>{s.remaining >= 0 ? `${s.remaining}d remaining` : 'overdue'}</b><em className="font-normal opacity-80">due {fmtDate(item.slaDue)}</em></span>
}

const fileColor = (doc: Doc) => doc.name.includes('QC') || doc.name.includes('Inspection') || doc.name.includes('cert') ? 'bg-warning-soft text-warning'
  : doc.name.includes('Drawing') || doc.name.includes('model') ? 'bg-info-soft text-info' : 'bg-brand-100 text-brand-500'

export function DocRow({ doc, onPreview }: { doc: Doc; onPreview: (d: Doc) => void }) {
  return <div className="flex items-center gap-2.5 border-t border-line-soft px-5 py-3 transition hover:bg-soft">
    <div className={`grid h-[33px] w-[33px] place-items-center rounded-lg ${fileColor(doc)}`}><FileText size={18} /></div>
    <div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-body">{doc.name}</strong><span className="block text-[10px] text-muted">{doc.size} · {doc.by} · {fmtDate(doc.at)}</span></div>
    <button className="icon-btn" title="Preview" onClick={() => onPreview(doc)}><Eye size={16} /></button>
    <button className="icon-btn" title="Download" onClick={() => downloadDoc(doc)}><Download size={16} /></button>
  </div>
}

export function downloadDoc(doc: Doc) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([`Geninue Engineering — demo document\n\n${doc.name}\nUploaded by ${doc.by} on ${doc.at}\n${doc.size}`], { type: 'text/plain' }))
  a.download = doc.name.endsWith('.pdf') || doc.name.endsWith('.zip') || doc.name.endsWith('.xlsx') || doc.name.endsWith('.step') || doc.name.endsWith('.nc') ? doc.name : `${doc.name}.txt`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function DocPanel({ item, config, onUpload }: { item: WorkItem; config?: StagePageConfig; onUpload: (name: string) => void }) {
  const [preview, setPreview] = useState<Doc | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const pick = () => fileRef.current?.click()
  return <section className="mb-5 rounded-card border border-line bg-surface shadow-card">
    <div className="flex items-start justify-between gap-4 px-5 pt-5">
      <div><h3 className="text-sm font-bold text-ink">Documents</h3><p className="mt-1.5 text-xs text-muted">{item.documents.length} attached · {config?.docTypes.length || 0} types</p></div>
      <div className="flex gap-1.5"><button className="ghost-btn" onClick={pick}><UploadCloud size={14} /> Upload</button></div>
      <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) { onUpload(f.name); e.target.value = '' } }} />
    </div>
    {config?.docTypes.length ? <div className="flex flex-wrap gap-1.5 px-5 pb-3">{config.docTypes.map(t => <button key={t} className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-soft px-2.5 py-1 text-[10.5px] font-semibold text-body transition hover:border-brand-200 hover:text-brand-500" onClick={() => onUpload(`${t}.pdf`)}><Plus size={11} /> {t}</button>)}</div> : null}
    {item.documents.length ? item.documents.map(d => <DocRow key={d.id} doc={d} onPreview={setPreview} />)
      : <EmptyState icon={<UploadCloud size={20} />} title="No documents" sub="Upload drawings, BOM, reports or certificates for this stage." />}
    {preview && <div className="modal-overlay" onClick={() => setPreview(null)}><div className="w-[min(480px,92vw)] overflow-hidden rounded-2xl border border-line bg-surface shadow-modal" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-line-soft px-5 py-4"><h3 className="text-[15px] font-bold text-ink">Preview — {preview.name}</h3><button className="icon-btn" onClick={() => setPreview(null)}><X size={17} /></button></div>
      <div className="flex flex-col items-center gap-1.5 px-5 py-8 text-center"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-100 text-brand-500"><FileText size={30} /></div><p className="mt-2 text-sm font-semibold text-ink"><strong>{preview.name}</strong></p><span className="text-xs text-muted">{preview.size} · uploaded by {preview.by} · {fmtDateTime(preview.at)}</span><em className="mt-2 max-w-[320px] text-xs text-faint">Version v1 — preview is simulated in this demo. CAD/PDF viewers can be attached here.</em></div>
      <div className="flex justify-end gap-2 border-t border-line-soft px-5 py-3.5"><button className="secondary-btn" onClick={() => downloadDoc(preview)}><Download size={14} /> Download</button><button className="primary-btn" onClick={() => setPreview(null)}>Close</button></div>
    </div></div>}
  </section>
}

export function ActionPanel({ item, onAct, onSend }: { item: WorkItem; onAct: (a: StageAction, note: string, signature: string) => void; onSend?: () => void }) {
  const actions = stageButtons(item)
  const [confirming, setConfirming] = useState<StageAction | null>(null)
  const [note, setNote] = useState('')
  const [sig, setSig] = useState(item.owner)
  const run = () => { if (confirming) { onAct(confirming, note, sig); setNote(''); setConfirming(null) } }
  const icons: Record<StageAction, ReactNode> = {
    Submit: <Send size={15} />, Approve: <Check size={15} />, Reject: <X size={15} />, Return: <FileText size={15} />,
    Rework: <FileText size={15} />, Advance: <FileText size={15} />, Hold: <FileText size={15} />, Resume: <FileText size={15} />, Cancel: <X size={15} />,
  }
  const kindCls: Record<string, string> = {
    primary: 'bg-brand-500 border-brand-500 text-white hover:bg-brand-600',
    approve: 'bg-brand-500 border-brand-500 text-white hover:bg-brand-600',
    danger: 'bg-danger-soft border-danger-line text-danger hover:bg-danger hover:text-white',
    warn: 'bg-warning-soft border-warning-line text-warning hover:bg-warning hover:text-white',
    default: 'bg-surface border-line-strong text-body hover:border-brand-200 hover:bg-brand-50 hover:text-brand-500',
    ghost: 'bg-transparent border-transparent text-brand-500 hover:bg-brand-100',
  }
  return <section className="mb-5 rounded-card border border-line bg-surface shadow-card">
    <div className="flex items-start justify-between gap-4 px-5 pt-5"><div><h3 className="text-sm font-bold text-ink">Stage actions</h3><p className="mt-1.5 text-xs text-muted">Approval engine — sign, comment, decide</p></div><Check size={17} className="card-head-icon" /></div>
    {onSend && item.status === 'In Progress' && <div className="flex flex-wrap gap-2.5 px-5 py-4"><button className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition hover:-translate-y-px ${kindCls.approve}`} onClick={onSend}><Send size={15} /> Send to customer</button></div>}
    {actions.length ? <div className="flex flex-wrap gap-2.5 px-5 py-4">{actions.map(a => <button key={a.action} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition hover:-translate-y-px ${kindCls[a.kind] || kindCls.default}`} onClick={() => setConfirming(a.action)}>{icons[a.action]}{a.label}</button>)}</div>
      : <EmptyState icon={<Check size={20} />} title="No pending actions" sub={`This record is ${item.status.toLowerCase()} — the owning department acts on it.`} />}
    {confirming && <div className="border-t border-line-soft px-5 pb-5 pt-3.5">
      <textarea value={note} onChange={e => setNote(e.target.value)} placeholder={`Reason / comment for ${confirming}…`} className="h-auto min-h-[72px] w-full resize-y rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-[13px] text-body outline-none transition focus:border-brand-200 focus:ring-3 focus:ring-brand-100" />
      <div className="mt-2.5 flex items-center gap-2"><span className="text-xs text-muted">Signature (demo)</span><input value={sig} onChange={e => setSig(e.target.value)} placeholder="Sign as…" className="h-9 w-48 rounded-lg border border-line-strong bg-surface px-3 text-[13px] text-body outline-none transition focus:border-brand-200 focus:ring-3 focus:ring-brand-100" /></div>
      <div className="mt-3 flex justify-end gap-2"><button className="secondary-btn" onClick={() => setConfirming(null)}>Cancel</button><button className={`primary-btn ${confirming === 'Reject' || confirming === 'Cancel' ? '!bg-danger !border-danger hover:!bg-[#a63228]' : ''}`} onClick={run}>Confirm {confirming}</button></div>
    </div>}
  </section>
}

export function AuditList({ item }: { item: WorkItem }) {
  return <section className="mb-5 rounded-card border border-line bg-surface shadow-card">
    <div className="flex items-start justify-between gap-4 px-5 pt-5"><div><h3 className="text-sm font-bold text-ink">Audit trail</h3><p className="mt-1.5 text-xs text-muted">Every update, status change and approval recorded</p></div><FileText size={17} className="card-head-icon" /></div>
    <div className="px-5 pb-5">{[...item.audit].reverse().map(e => <div className="flex gap-3 py-1.5" key={e.id}><div className="mt-1.5 h-2 w-2 flex-none rounded-full bg-brand-200" /><div className="min-w-0 flex-1"><p className="text-xs text-body"><strong className="font-semibold text-ink">{e.action}</strong> — {e.stage}</p><span className="block text-[10.5px] text-muted">{e.by} · {fmtDateTime(e.at)}{e.iteration > 1 ? ` · iteration ${e.iteration}` : ''}{e.signature ? ` · signed ${e.signature}` : ''}</span>{e.note && <em className="mt-0.5 block text-[11px] leading-relaxed text-muted">{e.note}</em>}</div></div>)}</div>
  </section>
}

export function ApprovalHistory({ item }: { item: WorkItem }) {
  const approvals = item.audit.filter(e => ['Submitted for approval', 'Approved & advanced', 'Completed', 'Rejected — returned to previous stage', 'Rejected', 'Requested changes', 'Rework raised'].includes(e.action))
  if (!approvals.length) return null
  return <section className="mb-5 rounded-card border border-line bg-surface shadow-card">
    <div className="flex items-start justify-between gap-4 px-5 pt-5"><div><h3 className="text-sm font-bold text-ink">Approval history</h3><p className="mt-1.5 text-xs text-muted">{approvals.length} decisions recorded</p></div><Check size={17} className="card-head-icon" /></div>
    <div className="px-5 pb-5">{approvals.reverse().map(e => <div className="flex gap-3 py-1.5" key={e.id}><div className="mt-1.5 h-2 w-2 flex-none rounded-full bg-success-soft border border-success-line" /><div className="min-w-0 flex-1"><p className="text-xs text-body"><strong className="font-semibold text-ink">{e.action}</strong></p><span className="block text-[10.5px] text-muted">{e.by} · {fmtDateTime(e.at)}{e.signature ? ` · signed ${e.signature}` : ''}{e.iteration > 1 ? ` · iteration ${e.iteration}` : ''}</span>{e.note && <em className="mt-0.5 block text-[11px] leading-relaxed text-muted">{e.note}</em>}</div></div>)}</div>
  </section>
}

export const stageDocConfig = (item: WorkItem) => STAGE_CONFIG[STAGES[item.stageIndex].key]
