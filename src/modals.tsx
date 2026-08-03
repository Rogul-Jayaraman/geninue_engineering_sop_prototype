import { useRef, useState, type ReactNode } from 'react'
import { Check, FileText, UploadCloud, X } from 'lucide-react'
import type { Comment, Issue, IssueSeverity, IssueStatus, Review, ReviewDecision, StageAction, StageFieldConfig, WorkItem } from './data/mockData'
import { STAGES, USERS } from './data/mockData'
import type { JobDetailsPayload } from './services/detailsService'
import { Field, fmtDateTime, initials } from './ui'

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <div className="modal-overlay" onClick={onClose}>
    <div className={`rounded-2xl border border-line bg-surface shadow-modal ${wide ? 'w-[min(880px,94vw)]' : 'w-[min(440px,94vw)]'}`} onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-line-soft px-5 py-4"><h3 className="text-[15px] font-bold text-ink">{title}</h3><button className="icon-btn" onClick={onClose}><X size={17} /></button></div>
      <div className="max-h-[78vh] overflow-y-auto px-5 py-4">{children}</div>
    </div>
  </div>
}

export function ConfirmModal({ title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose }: { title: string; message: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return <Modal title={title} onClose={onClose}>
    <p className="text-sm leading-relaxed text-body">{message}</p>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className={`primary-btn ${danger ? 'danger-btn' : ''}`} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
    </div>
  </Modal>
}

export function NoteModal({ title, placeholder, confirmLabel = 'Confirm', danger, signature, defaultSig, onConfirm, onClose }: { title: string; placeholder: string; confirmLabel?: string; danger?: boolean; signature?: boolean; defaultSig?: string; onConfirm: (note: string, sig: string) => void; onClose: () => void }) {
  const [note, setNote] = useState('')
  const [sig, setSig] = useState(defaultSig || '')
  return <Modal title={title} onClose={onClose}>
    <div className="grid gap-3"><Field label="Reason / comment"><textarea rows={4} value={note} onChange={e => setNote(e.target.value)} placeholder={placeholder} autoFocus /></Field>
    {signature && <Field label="Signature (demo)"><input value={sig} onChange={e => setSig(e.target.value)} placeholder="Sign as…" /></Field>}</div>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className={`primary-btn ${danger ? 'danger-btn' : ''}`} onClick={() => { onConfirm(note, sig); onClose() }}>{confirmLabel}</button>
    </div>
  </Modal>
}

export function RejectModal({ title, item, onConfirm, onClose }: { title: string; item: WorkItem; onConfirm: (note: string, sig: string, returnTo?: number) => void; onClose: () => void }) {
  const [note, setNote] = useState('')
  const [sig, setSig] = useState(item.owner)
  const [returnTo, setReturnTo] = useState(item.stageIndex)
  return <Modal title={title} onClose={onClose}>
    <div className="grid gap-3">
      <Field label="Return to"><select value={returnTo} onChange={e => setReturnTo(Number(e.target.value))}>{STAGES.slice(0, item.stageIndex + 1).map((s, i) => <option key={s.key} value={i}>{i + 1}. {s.name}</option>)}</select></Field>
      <Field label="Reason"><textarea rows={4} value={note} onChange={e => setNote(e.target.value)} placeholder="Why is this rejected / returned?" autoFocus /></Field>
      <Field label="Signature (demo)"><input value={sig} onChange={e => setSig(e.target.value)} /></Field>
    </div>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className="primary-btn danger-btn" onClick={() => { onConfirm(note, sig, returnTo); onClose() }}>Confirm Reject</button>
    </div>
  </Modal>
}

export function AssignModal({ title, item, onAssign, onClose }: { title: string; item: WorkItem; onAssign: (name: string) => void; onClose: () => void }) {
  const role = STAGES[item.stageIndex].role
  const people = USERS.filter(u => u.role === role || u.role.includes('Engineer'))
  return <Modal title={`${title} — ${item.id}`} onClose={onClose}>
    <p className="mb-3 text-sm text-body">Current owner: <strong className="font-semibold text-ink">{item.owner}</strong>. Pick the responsible person for {STAGES[item.stageIndex].name}.</p>
    <div className="grid gap-1">{people.map(p => <button key={p.id} className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition hover:border-line-strong hover:bg-soft" onClick={() => { onAssign(p.name); onClose() }}><div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-100 text-xs font-bold text-brand-500">{p.initials}</div><div className="flex-1"><strong className="block text-[13px] font-semibold text-ink">{p.name}</strong><span className="block text-xs text-muted">{p.role}</span></div><Check size={16} className="text-brand-500" /></button>)}</div>
  </Modal>
}

export function FormModal({ title, fields, values, onSave, onClose }: { title: string; fields: StageFieldConfig[]; values: Record<string, string>; onSave: (rec: Record<string, string>) => void; onClose: () => void }) {
  const [rec, setRec] = useState<Record<string, string>>({ ...values })
  const set = (k: string, v: string) => setRec(r => ({ ...r, [k]: v }))
  return <Modal title={title} onClose={onClose}>
    <div className="grid gap-3 sm:grid-cols-2">{fields.map(f => <Field key={f.key} label={f.label}><FieldControl field={f} value={rec[f.key] || ''} onChange={v => set(f.key, v)} /></Field>)}</div>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className="primary-btn" onClick={() => { onSave(rec); onClose() }}><Check size={14} /> Save</button>
    </div>
  </Modal>
}

export function CommentsModal({ comments, onDelete, onClose }: { comments: Comment[]; onDelete: (id: string) => void; onClose: () => void }) {
  return <Modal title={`Comments (${comments.length})`} onClose={onClose}>
    <div className="grid gap-2">{comments.length ? comments.map(c => <div key={c.id} className="flex items-start gap-3 rounded-xl border border-line-soft bg-soft px-3.5 py-3"><div className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-brand-100 text-[10.5px] font-bold text-brand-500">{initials(c.by)}</div><div className="min-w-0 flex-1"><strong className="block text-[12.5px] font-semibold text-ink">{c.by}</strong><span className="block text-[10px] text-faint">{fmtDateTime(c.at)}</span><p className="mt-1 text-[12.5px] leading-relaxed text-body">{c.text}</p></div><button className="icon-btn h-7 w-7 flex-none" title="Delete comment" onClick={() => onDelete(c.id)}><X size={13} /></button></div>) : <p className="py-6 text-center text-xs text-muted">No comments yet.</p>}</div>
  </Modal>
}

export function FieldControl({ field, value, onChange }: { field: StageFieldConfig; value: string; onChange: (v: string) => void }) {
  if (field.type === 'select') return <select value={value} onChange={e => onChange(e.target.value)}><option value="">—</option>{field.options?.map(o => <option key={o} value={o}>{o}</option>)}</select>
  if (field.type === 'textarea') return <textarea rows={3} value={value} onChange={e => onChange(e.target.value)} placeholder={field.placeholder} />
  return <input type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} value={value} onChange={e => onChange(e.target.value)} placeholder={field.placeholder} />
}

export function IssueModal({ item, issue, onSave, onClose }: { item: WorkItem; issue?: Issue; onSave: (input: { title: string; severity: IssueSeverity; description: string; assignedTo: string; status?: IssueStatus }) => void; onClose: () => void }) {
  const [title, setTitle] = useState(issue?.title || '')
  const [severity, setSeverity] = useState<IssueSeverity>(issue?.severity || 'Medium')
  const [description, setDescription] = useState(issue?.description || '')
  const [assignedTo, setAssignedTo] = useState(issue?.assignedTo || item.owner)
  const [status, setStatus] = useState<IssueStatus>(issue?.status || 'Open')
  const submit = () => { if (title.trim()) onSave({ title: title.trim(), severity, description, assignedTo, status }) }
  return <Modal title={issue ? `Edit issue — ${issue.title}` : `Create issue — ${item.id}`} onClose={onClose}>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Issue title"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Short title of the issue" autoFocus /></Field>
      <Field label="Severity"><select value={severity} onChange={e => setSeverity(e.target.value as IssueSeverity)}>{['Low', 'Medium', 'High', 'Critical'].map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
      <Field label="Description"><textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Details, impact, next steps" /></Field>
      <Field label="Assigned to"><select value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>{USERS.map(u => <option key={u.id} value={u.name}>{u.name} — {u.role}</option>)}</select></Field>
      <Field label="Status"><select value={status} onChange={e => setStatus(e.target.value as IssueStatus)}>{['Open', 'Resolved', 'Closed'].map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
    </div>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className="primary-btn" onClick={submit}>Save issue</button>
    </div>
  </Modal>
}

export function ReviewModal({ item, review, onSave, onClose }: { item: WorkItem; review?: Review; onSave: (input: { topic: string; reviewer: string; comment: string; decision: ReviewDecision }) => void; onClose: () => void }) {
  const [topic, setTopic] = useState(review?.topic || '')
  const [reviewer, setReviewer] = useState(review?.reviewer || item.owner)
  const [comment, setComment] = useState(review?.comment || '')
  const [decision, setDecision] = useState<ReviewDecision>(review?.decision || 'Approved')
  const submit = () => { if (topic.trim()) onSave({ topic: topic.trim(), reviewer, comment, decision }) }
  return <Modal title={review ? `Edit review — ${review.topic}` : `Add review — ${item.id}`} onClose={onClose}>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Review topic"><input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. DFM check, GD&T review" autoFocus /></Field>
      <Field label="Reviewer"><select value={reviewer} onChange={e => setReviewer(e.target.value)}>{USERS.map(u => <option key={u.id} value={u.name}>{u.name} — {u.role}</option>)}</select></Field>
      <Field label="Decision"><select value={decision} onChange={e => setDecision(e.target.value as ReviewDecision)}>{['Approved', 'Need Changes', 'Rejected'].map(d => <option key={d} value={d}>{d}</option>)}</select></Field>
      <Field label="Comment"><textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder="Review findings" /></Field>
    </div>
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={onClose}>Cancel</button>
      <button className="primary-btn" onClick={submit}>Save review</button>
    </div>
  </Modal>
}

export function UploadModal({ title, docTypes, onUpload, onClose }: { title: string; docTypes: string[]; onUpload: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const ext = (n: string) => n.endsWith('.pdf') || n.endsWith('.xlsx') || n.endsWith('.zip') || n.endsWith('.step') || n.endsWith('.nc') ? n : `${n}.pdf`
  const upload = (n: string) => { if (n.trim()) { onUpload(n.trim()); onClose() } }
  return <Modal title={title} onClose={onClose}>
    <div className="grid gap-3"><Field label="File name"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Inspection report.pdf" autoFocus /></Field>
    {docTypes.length > 0 && <div className="flex flex-wrap gap-1.5">{docTypes.map(t => <button key={t} className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-soft px-2.5 py-1 text-[10.5px] font-semibold text-body transition hover:border-brand-200 hover:text-brand-500" onClick={() => upload(ext(t))}><FileText size={11} /> {t}</button>)}</div>}</div>
    <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) upload(f.name); e.target.value = '' }} />
    <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3.5">
      <button className="secondary-btn" onClick={() => fileRef.current?.click()}><UploadCloud size={14} /> Browse file</button>
      <button className="primary-btn" onClick={() => upload(name || docTypes[0] || 'document.pdf')}>Upload</button>
    </div>
  </Modal>
}

export function TimelineModal({ payload, onClose }: { payload: JobDetailsPayload; onClose: () => void }) {
  return <Modal title={`Timeline — ${payload.item.id}`} onClose={onClose} wide>
    <div className="wf-steps">{payload.workflow.map((w, i) => {
      const st = w.state
      return <div key={w.stage.key} className={`wf-step ${st}`}>
        <div className="wf-node"><span>{st === 'done' ? <Check size={14} /> : <b>{w.stage.seq + 1}</b>}</span>{i < payload.workflow.length - 1 && <i className="wf-line" />}</div>
        <div className="wf-body"><strong>{w.stage.name} <em>{w.stage.slaDays}d SLA</em></strong><span>{w.stage.group} · {w.stage.role}</span>
          {st === 'current' && <span className="wf-done-note">in progress — current stage</span>}
          {w.completedAt && <span className="wf-done-note">✓ completed {fmtDateTime(w.completedAt)}{w.durationDays != null ? ` · ${w.durationDays}d` : ''}</span>}
          {st === 'rework' && <span className="wf-done-note">rework — iteration {payload.item.iteration}</span>}
          {st === 'pending' && <span className="wf-done-note">locked — not yet reached</span>}
        </div>
      </div>
    })}    </div>
  </Modal>
}
