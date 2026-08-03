import { useEffect, useState } from 'react'
import { ArrowLeft, Check, CheckCircle2, Download, Eye, FileText, History, Plus, Replace, Send, ShieldAlert, Timer, Trash2 } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Issue, MachiningOp, Review, StageAction, WorkItem } from '../data/mockData'
import { KIND_LABEL, STAGES } from '../data/mockData'
import { detailsService, type JobDetailsPayload } from '../services/detailsService'
import { isOverdue } from '../services/workflowService'
import { STAGE_ACTIONS, type StageActionDef } from '../stageConfig'
import { StatusBadge, fmtDate, fmtDateTime, fmtINR, initials, stageDocConfig, downloadDoc } from '../ui'
import { AssignModal, CommentsModal, ConfirmModal, FormModal, IssueModal, Modal, NoteModal, RejectModal, ReviewModal, TimelineModal, UploadModal } from '../modals'

const ACTOR = 'Rohan Kumar'

type ModalState =
  | { kind: 'engine'; def: StageActionDef }
  | { kind: 'assign'; def: StageActionDef }
  | { kind: 'form'; def: StageActionDef }
  | { kind: 'issue'; def: StageActionDef; issue?: Issue }
  | { kind: 'review'; def: StageActionDef; review?: Review }
  | { kind: 'upload'; def: StageActionDef }
  | { kind: 'handoff'; def: StageActionDef }
  | { kind: 'generate'; def: StageActionDef }
  | { kind: 'timeline' }
  | { kind: 'comments' }
  | { kind: 'op'; op: MachiningOp; action: 'Start' | 'Complete' }
  | { kind: 'confirm'; title: string; message: string; confirmLabel: string; danger?: boolean; onConfirm: () => void }

export default function DetailsPage({ onChanged, onToast }: { onChanged: () => void; onToast: (m: string, tone?: 'success' | 'error') => void }) {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const editMode = params.get('mode') === 'edit'
  const navigate = useNavigate()
  const [payload, setPayload] = useState<JobDetailsPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState('')
  const [modal, setModal] = useState<ModalState | null>(null)
  const [comment, setComment] = useState('')

  const load = () => {
    setLoading(true); setFailed(false); setBusy('')
    detailsService.getJobDetails(id)
      .then(p => setPayload(p))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [id])
  useEffect(() => { if (editMode && payload && !loading) setModal({ kind: 'form', def: STAGE_ACTIONS[STAGES[payload.item.stageIndex].key]?.find(a => a.key === 'edit') || { key: 'edit', label: 'Edit record', kind: 'default', modal: 'form' } }) }, [editMode, loading])

  const run = async (mut: () => Promise<JobDetailsPayload>, done: string) => {
    setBusy(done)
    try {
      const p = mut()
      setPayload(detailsService.buildPayload(id))
      const resolved = await p
      setPayload(resolved)
      onToast(done); onChanged()
    } catch {
      onToast(`${done} — failed. Please retry.`, 'error')
      try { setPayload(await detailsService.getJobDetails(id)) } catch { /* keep snapshot */ }
    } finally { setBusy('') }
  }

  if (loading) return <section className="mx-auto max-w-[1200px]"><div className="h-44 animate-pulse rounded-card bg-hover" /><div className="mt-4 h-72 animate-pulse rounded-card bg-hover" /><div className="mt-4 h-72 animate-pulse rounded-card bg-hover" /></section>
  if (failed || !payload) {
    return <section className="mx-auto max-w-[600px]"><div className="rounded-card border border-line bg-surface p-8 text-center shadow-card"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger"><ShieldAlert size={26} /></div><h2 className="text-lg font-bold text-ink">Could not load record</h2><p className="mt-1 text-[13px] text-muted">The mock service returned a simulated network error. Retry to refetch.</p><div className="mt-4"><button className="primary-btn" onClick={load}>Retry</button></div></div></section>
  }

  const item = payload.item
  const stage = STAGES[item.stageIndex]
  const cfg = stageDocConfig(item) || { key: stage.key, title: stage.name, blurb: '', fields: [], docTypes: [] }
  const closed = ['Completed', 'Cancelled', 'Rejected'].includes(item.status)
  const actions = (STAGE_ACTIONS[stage.key] || []).filter(a => {
    if (closed) return false
    if (item.status === 'Approved') return !!a.handoff
    return !a.handoff
  })
  const openIssues = item.issues.filter(i => i.status === 'Open').length
  const backTo = item.kind === 'job' ? '/jobs' : `/list/${STAGES[item.stageIndex].key}`

  const openModal = (def: StageActionDef) => {
    if (def.key === 'markDispatched') {
      setModal({ kind: 'confirm', title: 'Mark Dispatched', message: `Mark ${id} as dispatched? The dispatch date will be set to today.`, confirmLabel: 'Mark Dispatched',
        onConfirm: () => run(() => detailsService.updateStageData(id, { dispatchDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }), `${id} marked as Dispatched`) })
      return
    }
    switch (def.modal) {
      case 'engine': setModal({ kind: 'engine', def }); break
      case 'assign': setModal({ kind: 'assign', def }); break
      case 'form': setModal({ kind: 'form', def }); break
      case 'issue': setModal({ kind: 'issue', def }); break
      case 'review': setModal({ kind: 'review', def }); break
      case 'upload': setModal({ kind: 'upload', def }); break
      case 'handoff': setModal({ kind: 'handoff', def }); break
      case 'generate': setModal({ kind: 'generate', def }); break
      case 'notify': onToast(def.msg || `${def.label} done`); break
      case 'confirm': break
    }
  }

  const submitComment = () => { const t = comment.trim(); if (!t) return; setComment(''); run(() => detailsService.addComment(id, t), 'Comment posted') }

  const runAction = (a: StageAction, note: string, sig: string, returnTo?: number) => {
    const m: Record<StageAction, () => Promise<JobDetailsPayload>> = {
      Approve: () => detailsService.approveStage(id, note, sig || ACTOR),
      Submit: () => detailsService.submitStage(id, note, sig || ACTOR),
      Reject: () => detailsService.rejectStage(id, { note, signature: sig || ACTOR, ...(returnTo != null && returnTo < item.stageIndex ? { returnTo } : {}) }),
      Return: () => detailsService.returnStage(id, note),
      Rework: () => detailsService.returnStage(id, note),
      Hold: () => detailsService.holdStage(id, note),
      Resume: () => detailsService.resumeStage(id, note),
      Cancel: () => detailsService.cancelStage(id, note),
      Advance: () => detailsService.moveNextStage(id, note, sig || ACTOR),
    }
    run(() => m[a](), `${id} — ${a} applied`)
  }

  const actionKind = (k: string) => k === 'approve' ? 'bg-brand-500 border-brand-500 text-white hover:bg-brand-600'
    : k === 'danger' ? 'bg-danger-soft border-danger-line text-danger hover:bg-danger hover:text-white'
    : k === 'warn' ? 'bg-warning-soft border-warning-line text-warning hover:bg-warning hover:text-white'
    : k === 'ghost' ? 'bg-transparent border-transparent text-brand-500 hover:bg-brand-100'
    : 'bg-surface border-line-strong text-body hover:border-brand-300 hover:bg-brand-50 hover:text-brand-500'
  const detailCard = 'mb-4 rounded-card border border-line bg-surface p-5 shadow-card'
  const cardHead = 'mb-4 flex items-start justify-between gap-3'
  const cardTitle = 'text-sm font-bold text-ink'
  const cardSub = 'mt-1 text-xs text-muted'
  const iconBtn = 'icon-btn h-8 w-8'
  const fieldLabel = 'text-[10px] font-medium uppercase tracking-[0.08em] text-faint'
  const fieldVal = 'text-[12.5px] font-semibold text-ink'
  const hint = 'px-1 py-4 text-[12px] leading-relaxed text-muted'

  return <section className="mx-auto max-w-[1400px]">
    <button className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-brand-500" onClick={() => navigate(backTo)}><ArrowLeft size={15} /> Back to list</button>

    <section className="mb-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">{KIND_LABEL[item.kind]} · {stage.seq + 1}. {stage.name} · {stage.group}</div><h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{item.project}</h1><div className="mt-2.5 flex items-center gap-2 text-[12.5px] text-muted"><div className="company-logo large">{initials(item.customer)}</div><span className="font-medium text-body">{item.customer}</span><span className="text-faint">•</span><span>{item.contact}</span></div></div>
        <div className="flex flex-none items-center gap-2"><StatusBadge status={item.status} overdue={isOverdue(item)} /><PriorityBadgeBadge item={item} /></div>
      </div>
      <div className="mt-5 grid gap-3 border-t border-line-soft pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {([['Job / record no.', item.id], ['Current stage', stage.name], ['Department', stage.group], ['Assigned user', item.owner], ['Priority', item.priority], ['Status', item.status], ['Created', fmtDate(item.startedAt)], ['Last updated', item.audit.length ? fmtDateTime(item.audit[item.audit.length - 1].at) : '—']] as [string, string][]).map(([l, v]) => <div className="grid gap-1" key={l}><span className={fieldLabel}>{l}</span><strong className={fieldVal}>{v}</strong></div>)}
      </div>
    </section>

    <section className="mb-4 flex flex-wrap items-center gap-2 rounded-card border bg-surface p-4 shadow-card">
      <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint">Status</span>
      <StatusBadge status={item.status} overdue={isOverdue(item)} />
      <PriorityBadgeBadge item={item} />
      <span className="text-[11px] text-muted">· due {fmtDate(item.slaDue)}</span>
      <span className="text-[11px] text-muted">· {item.documents.length} docs</span>
      <span className="text-[11px] text-muted">· {openIssues} open issues</span>
      {item.status === 'Rework' || item.status === 'Returned' ? <span className="text-[11px] font-semibold text-warning">· iteration {item.iteration}</span> : item.iteration > 1 && <span className="text-[11px] font-semibold text-warning">· iteration {item.iteration}</span>}
    </section>

    <div className="grid gap-4">
      <section className={detailCard}>
        <div className={cardHead}>
          <div><h3 className={cardTitle}>Stage workspace — {cfg.title}</h3><p className={cardSub}>{cfg.blurb || 'Operational data for this stage.'}</p></div>
          <div className="flex-none"><button className="ghost-btn" onClick={() => setModal({ kind: 'timeline' })}><History size={14} /> History</button></div>
        </div>
        {stage.key === 'rfq'
          ? <RfqWorkspace item={item} />
          : stage.key === 'machining'
            ? <MachiningOps item={item} busy={busy} onOp={(op, action) => setModal({ kind: 'op', op, action })} />
            : <>
              {cfg.fields.length > 0 && <div className="ws-grid">{cfg.fields.map(f => <div className="ws-cell" key={f.key}><span className={fieldLabel}>{f.label}</span><strong className={fieldVal}>{item.data[f.key] || '—'}</strong></div>)}</div>}
              {item.note && item.note !== 'No note provided.' && <div className="mt-4 rounded-xl border border-line-soft bg-soft px-4 py-3"><span className={fieldLabel}>Remarks</span><p className="mt-1 text-[12.5px] leading-relaxed text-body">{item.note}</p></div>}
              {!cfg.fields.length && !item.note && <p className={hint}>This stage runs through its own operations — see below.</p>}
            </>}
      </section>

      <section className={detailCard}>
        <div className={cardHead}><div><h3 className={cardTitle}>Issues</h3><p className={cardSub}>{item.issues.length} logged · {openIssues} open</p></div>
          <button className="ghost-btn" onClick={() => setModal({ kind: 'issue', def: { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' } })}><Plus size={14} /> Create Issue</button></div>
        {item.issues.length ? item.issues.map(issue => <IssueRow key={issue.id} item={item} issue={issue} onEdit={() => setModal({ kind: 'issue', def: { key: 'issue', label: 'Edit Issue', kind: 'default', modal: 'issue' }, issue })}
          onStatus={(s) => setModal({ kind: 'confirm', title: `Mark issue ${s.toLowerCase()}`, message: `Mark "${issue.title}" as ${s}?`, confirmLabel: s, onConfirm: () => run(() => detailsService.setIssueStatus(id, issue.id, s), `Issue ${issue.title} → ${s}`) })} />)
          : <p className={hint}>No issues logged for this record.</p>}
      </section>

      <section className={detailCard}>
        <div className={cardHead}><div><h3 className={cardTitle}>Reviews</h3><p className={cardSub}>{item.reviews.length} decisions recorded</p></div>
          <button className="ghost-btn" onClick={() => setModal({ kind: 'review', def: { key: 'review', label: 'Add Review', kind: 'default', modal: 'review' } })}><Plus size={14} /> Add Review</button></div>
        {item.reviews.length ? item.reviews.map(rev => <ReviewRow key={rev.id} item={item} review={rev} onEdit={() => setModal({ kind: 'review', def: { key: 'review', label: 'Edit Review', kind: 'default', modal: 'review' }, review: rev })}
          onDelete={() => setModal({ kind: 'confirm', title: 'Delete review', message: `Delete review "${rev.topic}"? This cannot be undone.`, confirmLabel: 'Delete', danger: true, onConfirm: () => run(() => detailsService.deleteReview(id, rev.id), `Review deleted — ${rev.topic}`) })} />)
          : <p className={hint}>No reviews recorded yet.</p>}
      </section>

      <section className={detailCard}>
        <div className={cardHead}><div><h3 className={cardTitle}>Documents & attachments</h3><p className={cardSub}>{item.documents.length} attached</p></div>
          <button className="ghost-btn" onClick={() => setModal({ kind: 'upload', def: { key: 'upload', label: 'Upload Document', kind: 'default', modal: 'upload' } })}><Plus size={14} /> Upload</button></div>
        {item.documents.length
          ? <div className="overflow-x-auto"><table className="w-full text-left text-[12px]">
              <thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Document', 'Type', 'Size', 'Uploaded by', 'Date', ''].map(th => <th key={th} className="px-4 py-2.5 font-semibold">{th}</th>)}</tr></thead>
              <tbody>{item.documents.map(d => (
                <tr key={d.id} className="border-b border-line-soft last:border-0">
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><div className={`grid h-9 w-9 flex-none place-items-center rounded-lg ${d.name.includes('Drawing') || d.name.includes('model') ? 'bg-info-soft text-info' : 'bg-brand-100 text-brand-500'}`}><FileText size={16} /></div><div><strong className="block text-[12.5px] font-semibold text-ink">{d.name}</strong><span className="block text-[10px] text-muted">v{d.version} · {d.name.split('.').pop()}</span></div></div></td>
                  <td className="px-4 py-3 text-muted">{docType(d.name)}</td>
                  <td className="px-4 py-3 text-muted">{d.size}</td>
                  <td className="px-4 py-3 text-muted">{d.by}</td>
                  <td className="px-4 py-3 text-muted">{fmtDate(d.at)}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-0.5">
                    <button title="Preview" className={iconBtn} onClick={() => setModal({ kind: 'confirm', title: `Preview — ${d.name}`, message: `${d.name} · ${d.size} · uploaded by ${d.by} on ${fmtDateTime(d.at)}. Preview is simulated in this demo.`, confirmLabel: 'Download', onConfirm: () => downloadDoc(d) })}><Eye size={14} /></button>
                    <button title="Download" className={iconBtn} onClick={() => downloadDoc(d)}><Download size={14} /></button>
                    <button title="Replace" className={iconBtn} onClick={() => setModal({ kind: 'upload', def: { key: 'replace', label: `Replace — ${d.name}`, kind: 'default', modal: 'upload' } })}><Replace size={14} /></button>
                    <button title="Delete" className={iconBtn} onClick={() => setModal({ kind: 'confirm', title: 'Delete document', message: `Delete "${d.name}"? This cannot be undone.`, confirmLabel: 'Delete', danger: true, onConfirm: () => run(() => detailsService.deleteDocument(id, d.id), `Deleted ${d.name}`) })}><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table></div>
          : <p className={hint}>No documents attached for this stage.</p>}
      </section>

      <section className={detailCard}>
        <div className={cardHead}><div><h3 className={cardTitle}>Comments</h3><p className={cardSub}>{item.comments.length} on this record</p></div>
          {item.comments.length > 2 && <button className="ghost-btn" onClick={() => setModal({ kind: 'comments' })}><History size={14} /> View All ({item.comments.length})</button>}</div>
        <div className="flex gap-2"><input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment…" className="h-10 flex-1 !rounded-xl !border-line-strong !px-3.5 !py-0 !text-[12.5px]" onKeyDown={e => { if (e.key === 'Enter' && comment.trim()) submitComment() }} /><button className="secondary-btn" disabled={!comment.trim()} onClick={submitComment}><Send size={14} /> Post</button></div>
        <div className="mt-3 grid gap-2">{item.comments.slice(-2).map(c => <div className="flex items-start gap-3 rounded-xl border border-line-soft bg-soft px-3.5 py-3" key={c.id}><div className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-brand-100 text-[10.5px] font-bold text-brand-500">{initials(c.by)}</div><div className="min-w-0 flex-1"><strong className="block text-[12.5px] font-semibold text-ink">{c.by}</strong><span className="block text-[10px] text-faint">{fmtDateTime(c.at)}</span><p className="mt-1 text-[12.5px] leading-relaxed text-body">{c.text}</p></div><button className="icon-btn h-7 w-7 flex-none" title="Delete" onClick={() => run(() => detailsService.deleteComment(id, c.id), 'Comment deleted')}><Trash2 size={13} /></button></div>)}
          {!item.comments.length && <p className={hint}>No comments yet — start the conversation.</p>}
        </div>
      </section>
    </div>

    <section className="rounded-card border border-line bg-surface p-5 shadow-card">
      <div className={cardHead}><div><h3 className={cardTitle}>Actions — {stage.name}</h3><p className={cardSub}>Every action opens a dialog · {stage.role}</p></div><Check size={17} className="card-head-icon" /></div>
      {busy && <p className="mb-3 text-[11.5px] font-semibold text-brand-500">{busy}…</p>}
      <div className="flex flex-wrap gap-2">{actions.map(a => <button key={a.key} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition hover:-translate-y-px ${actionKind(a.kind)}`} onClick={() => openModal(a)}>{a.label}</button>)}</div>
      {!actions.length && <p className={hint}>No actions available for this record.</p>}
    </section>

    {modal && renderModal(modal)}
  </section>

  function renderModal(m: ModalState) {
    switch (m.kind) {
      case 'engine':
        return m.def.engine === 'Reject'
          ? <RejectModal title={`${m.def.label} — ${item.id}`} item={item} onConfirm={(note, sig, rt) => runAction('Reject', note, sig, rt)} onClose={() => setModal(null)} />
          : <NoteModal title={`${m.def.label} — ${item.id}`} placeholder={`Reason / comment for ${m.def.label}…`} confirmLabel={m.def.label} danger={m.def.engine === 'Cancel'} signature={m.def.engine === 'Approve' || m.def.engine === 'Submit'} defaultSig={item.owner}
            onConfirm={(note, sig) => runAction(m.def.engine as StageAction, note, sig)} onClose={() => setModal(null)} />
      case 'assign':
        return <AssignModal title={m.def.label} item={item} onAssign={name => run(() => detailsService.assignEngineer(id, name), `${id} assigned to ${name}`)} onClose={() => setModal(null)} />
      case 'form': {
        const fields = m.def.field ? cfg.fields.filter(f => f.key === m.def.field) : cfg.fields
        return <FormModal title={`${m.def.label} — ${item.id}`} fields={fields} values={item.data}
          onSave={rec => run(() => detailsService.updateStageData(id, Object.fromEntries(fields.map(f => [f.key, rec[f.key]]))), `Stage data saved for ${id}`)} onClose={() => setModal(null)} />
      }
      case 'issue':
        return <IssueModal item={item} issue={m.issue}
          onSave={input => run(() => m.issue
            ? detailsService.updateIssue(id, m.issue.id, input)
            : detailsService.addIssue(id, input), m.issue ? `Issue updated — ${input.title}` : `Issue logged — ${input.title}`)} onClose={() => setModal(null)} />
      case 'review':
        return <ReviewModal item={item} review={m.review}
          onSave={input => run(() => m.review
            ? detailsService.updateReview(id, m.review.id, input)
            : detailsService.addReview(id, input), m.review ? `Review updated — ${input.topic}` : `Review added — ${input.topic}`)} onClose={() => setModal(null)} />
      case 'upload':
        return <UploadModal title={`${m.def.label} — ${item.id}`} docTypes={cfg.docTypes} onUpload={n => run(() => detailsService.uploadDocument(id, n), `${n} uploaded to ${id}`)} onClose={() => setModal(null)} />
      case 'handoff':
        return <NoteModal title={`${m.def.label} — ${item.id}`} placeholder={`Note / reference for the ${m.def.label}…`} confirmLabel={m.def.label} signature defaultSig={item.owner}
          onConfirm={(note, sig) => run(() => detailsService.handoff(id, note, sig || ACTOR), `${m.def.label} created from ${id}`)} onClose={() => setModal(null)} />
      case 'generate':
        return <ConfirmModal title="Generate document" message={`Generate "${m.def.doc}" for ${item.id}?`} confirmLabel="Generate"
          onConfirm={() => run(() => detailsService.generate(id, m.def.doc || `${m.def.label}.pdf`), `${m.def.doc} generated for ${id}`)} onClose={() => setModal(null)} />
      case 'timeline':
        return <TimelineModal payload={payload as JobDetailsPayload} onClose={() => setModal(null)} />
      case 'comments':
        return <CommentsModal comments={item.comments} onDelete={cid => run(() => detailsService.deleteComment(id, cid), 'Comment deleted')} onClose={() => setModal(null)} />
      case 'op': {
        const start = m.action === 'Start'
        return <NoteModal title={`${m.action} — ${m.op.op}`} placeholder={`Note for ${m.op.op} on ${m.op.machine}…`} confirmLabel={m.action}
          onConfirm={(note) => run(() => detailsService.op(id, m.op.id, start ? { status: 'In Progress', start: new Date().toISOString() } : { status: 'Done', end: new Date().toISOString() }), `${m.op.op} → ${m.action}`)} onClose={() => setModal(null)} />
      }
      case 'confirm':
        return <ConfirmModal title={m.title} message={m.message} confirmLabel={m.confirmLabel} danger={m.danger} onConfirm={m.onConfirm} onClose={() => setModal(null)} />
    }
  }
}

const docType = (n: string) => n.includes('Drawing') ? 'Drawing'
  : n.includes('BOM') ? 'BOM'
  : n.includes('NCR') ? 'NCR'
  : n.includes('Inspection') ? 'Inspection'
  : n.includes('report') || n.includes('Report') ? 'Report'
  : n.includes('quote') || n.includes('Quote') ? 'Quotation'
  : n.includes('request') || n.includes('Request') ? 'Request'
  : n.includes('PO-') ? 'Purchase order'
  : n.split('.').pop()?.toUpperCase() || 'Document'

function RfqWorkspace({ item }: { item: WorkItem }) {
  const spec: [string, string][] = [
    ['Customer', item.customer],
    ['Part name', item.data?.partName || item.project],
    ['Contact', item.contact],
    ['Drawing number', item.data?.drawingNumber || '—'],
    ['Material', item.material],
    ['Quantity', `${item.qty} pcs`],
    ['Order value', fmtINR(item.value)],
    ['Target date', item.data?.targetDate ? fmtDate(item.data.targetDate) : fmtDate(item.slaDue)],
  ]
  return <div>
    <div className="spec-grid">{spec.map(([l, v]) => <div className="spec-item" key={l}><span className="text-[10px] font-medium uppercase tracking-[0.08em] text-faint">{l}</span><strong className="text-[12.5px] font-semibold text-ink">{v}</strong></div>)}</div>
    {item.note && item.note !== 'No note provided.' && <div className="mt-4 rounded-xl border border-line-soft bg-soft px-4 py-3"><span className="text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Remarks / requirements</span><p className="mt-1 text-[12.5px] leading-relaxed text-body">{item.note}</p></div>}
  </div>
}

function PriorityBadgeBadge({ item }: { item: WorkItem }) {
  const dot = item.priority === 'High' ? 'bg-[#c87565]' : item.priority === 'Medium' ? 'bg-[#e0a24b]' : 'bg-[#6fbe8f]'
  return <span className="inline-flex items-center gap-1.5 rounded-lg bg-hover px-2.5 py-1.5 text-[10.5px] font-semibold text-body"><i className={`h-[7px] w-[7px] rounded-full ${dot}`} />{item.priority}</span>
}

function IssueRow({ item, issue, onEdit, onStatus }: { item: WorkItem; issue: Issue; onEdit: () => void; onStatus: (s: 'Resolved' | 'Closed') => void }) {
  return <div className="flex items-start gap-3 border-t border-line-soft py-3">
    <span className={`sev sev-${issue.severity.toLowerCase()}`}>{issue.severity}</span>
    <div className="min-w-0 flex-1"><strong className="block text-[13px] font-semibold text-ink">{issue.title}</strong><p className="mt-0.5 text-xs leading-relaxed text-muted">{issue.description}</p><span className="mt-0.5 block text-[10.5px] text-faint">by {issue.by} · {fmtDate(issue.at)} · assigned {issue.assignedTo}</span></div>
    <div className="flex-none"><StatusBadge status={issue.status as never} /></div>
    <div className="flex flex-none items-center gap-0.5">
      <button title="Edit" className="icon-btn h-8 w-8" onClick={onEdit}><Eye size={14} /></button>
      {issue.status === 'Open' && <button title="Resolve" className="icon-btn h-8 w-8" onClick={() => onStatus('Resolved')}><Check size={14} /></button>}
      {issue.status !== 'Closed' && <button title="Close" className="icon-btn h-8 w-8" onClick={() => onStatus('Closed')}><CheckCircle2 size={14} /></button>}
    </div>
  </div>
}

function ReviewRow({ item, review, onEdit, onDelete }: { item: WorkItem; review: Review; onEdit: () => void; onDelete: () => void }) {
  return <div className="flex items-start gap-3 border-t border-line-soft py-3">
    <div className="min-w-0 flex-1"><strong className="block text-[13px] font-semibold text-ink">{review.topic}</strong><p className="mt-0.5 text-xs leading-relaxed text-muted">{review.comment || 'No comment'}</p><span className="mt-0.5 block text-[10.5px] text-faint">by {review.reviewer} · {fmtDate(review.at)}</span></div>
    <span className={`decision decision-${review.decision.toLowerCase().replace(' ', '-')}`}>{review.decision}</span>
    <div className="flex flex-none items-center gap-0.5">
      <button title="Edit" className="icon-btn h-8 w-8" onClick={onEdit}><Eye size={14} /></button>
      <button title="Delete" className="icon-btn h-8 w-8" onClick={onDelete}><Trash2 size={14} /></button>
    </div>
  </div>
}

function MachiningOps({ item, busy, onOp }: { item: WorkItem; busy: string; onOp: (op: MachiningOp, action: 'Start' | 'Complete') => void }) {
  const ops = item.operations || []
  const done = ops.filter(o => o.status === 'Done').length
  if (!ops.length) return <p className="px-1 py-4 text-[12px] text-muted">No operations configured for this record.</p>
  return <div>
    <div className="planning-bar mb-4"><span className="text-[11.5px] font-medium text-muted">Machining progress</span>{ops.map(o => <i key={o.id} className={`h-2 w-8 flex-none rounded-full ${o.status === 'Done' ? 'bg-success' : o.status === 'In Progress' ? 'bg-warning' : 'bg-line-strong'}`} />)}<b className="text-[11px] font-bold text-ink">{done}/{ops.length} ops done</b></div>
    <div className="overflow-x-auto"><table className="w-full text-left text-[12px]"><thead><tr className="border-b border-line-soft text-[10px] uppercase tracking-[0.08em] text-faint">{['Operation', 'Machine', 'Operator', 'Status', 'Timing', ''].map(th => <th key={th} className="px-4 py-2.5 font-semibold">{th}</th>)}</tr></thead>
      <tbody>{ops.map(o => <tr key={o.id} className="border-b border-line-soft last:border-0">
        <td className="px-4 py-3 font-medium text-body">{o.op}</td>
        <td className="px-4 py-3"><span className="machine-tag">{o.machine}</span></td>
        <td className="px-4 py-3 text-muted">{o.operator}</td>
        <td className="px-4 py-3"><StatusBadge status={o.status as never} /></td>
        <td className="px-4 py-3 text-muted">{o.start ? `${fmtDate(o.start)}${o.end ? ` → ${fmtDate(o.end)}` : ' · running'}` : '—'}</td>
        <td className="px-4 py-3">{o.status === 'Queued' ? <button className="ghost-btn" onClick={() => onOp(o, 'Start')}><Timer size={13} /> Start</button>
          : o.status === 'In Progress' ? <button className="ghost-btn" onClick={() => onOp(o, 'Complete')}><CheckCircle2 size={13} /> Complete</button>
          : <span className="text-[11px] font-semibold text-success">done</span>}</td>
      </tr>)}</tbody></table></div>
  </div>
}
