import { useState, type ReactNode } from 'react'
import { ArrowLeft, Plus, Save, Send, Trash2, UploadCloud, X } from 'lucide-react'

export function PageHeader({ eyebrow, title, blurb, onBack }: { eyebrow: string; title: string; blurb: string; onBack: () => void }) {
  return <>
    <button className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-brand-500" onClick={onBack}><ArrowLeft size={14} /> Back to list</button>
    <div className="mb-5"><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">{eyebrow}</div><h1 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h1><p className="mt-1.5 max-w-[640px] text-[13px] leading-relaxed text-muted">{blurb}</p></div>
  </>
}

export function FormSection({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return <section className="grid gap-4 border-b border-line-soft pb-5 last:border-0 last:pb-0">
    <div><h3 className="text-sm font-bold text-ink">{title}</h3>{sub && <p className="mt-1 text-xs text-muted">{sub}</p>}</div>
    {children}
  </section>
}

export function EditableTable({ columns, value, onChange }: { columns: { key: string; label: string }[]; value: Record<string, string>[]; onChange: (rows: Record<string, string>[]) => void }) {
  const set = (i: number, k: string, v: string) => onChange(value.map((r, j) => j === i ? { ...r, [k]: v } : r))
  const add = () => onChange([...value, Object.fromEntries(columns.map(c => [c.key, '']))])
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i))
  return <div className="overflow-x-auto rounded-lg border border-line-strong">
    <table className="w-full text-left text-[12px]"><thead><tr className="border-b border-line-soft bg-soft text-[10px] uppercase tracking-[0.08em] text-faint">{columns.map(c => <th key={c.key} className="px-3 py-2.5 font-semibold">{c.label}</th>)}<th className="px-3 py-2.5" /></tr></thead>
      <tbody>{value.map((row, i) => <tr key={i} className="border-b border-line-soft last:border-0">{columns.map(c => <td key={c.key} className="px-2 py-2"><input value={row[c.key]} onChange={e => set(i, c.key, e.target.value)} className="!w-full !rounded-md !border-line-strong !px-2.5 !py-1.5 !text-xs" /></td>)}<td className="px-2 py-2"><button className="icon-btn h-7 w-7" title="Remove row" onClick={() => remove(i)}><Trash2 size={13} /></button></td></tr>)}</tbody>
      <tfoot>{value.length === 0 && <tr><td className="px-3 py-3 text-center text-[11px] text-muted" colSpan={columns.length + 1}>No items yet</td></tr>}<tr><td className="px-2 py-2" colSpan={columns.length + 1}><button className="ghost-btn" onClick={add}><Plus size={13} /> Add row</button></td></tr></tfoot>
    </table>
  </div>
}

export function FileUpload({ value, onChange }: { value: string[]; onChange: (files: string[]) => void }) {
  const [name, setName] = useState('')
  const add = () => { if (name.trim()) { onChange([...value, name.trim()]); setName('') } }
  return <div className="grid gap-2">
    {value.map((f, i) => <div className="flex items-center gap-2.5 rounded-lg border border-line-soft bg-soft px-3 py-2" key={i}><UploadCloud size={14} className="flex-none text-brand-500" /><span className="min-w-0 flex-1 truncate text-xs font-medium text-body">{f}</span><button className="icon-btn h-7 w-7" onClick={() => onChange(value.filter((_, j) => j !== i))}><X size={13} /></button></div>)}
    <div className="flex gap-2"><input value={name} onChange={e => setName(e.target.value)} placeholder="File name… e.g. Enquiry drawings.pdf" className="h-9 flex-1 !rounded-lg !border-line-strong !px-3 !py-0 !text-xs" onKeyDown={e => e.key === 'Enter' && add()} /><button className="secondary-btn" onClick={add}><Plus size={14} /> Add</button></div>
  </div>
}

export function FormFooter({ onCancel, onSaveDraft, onSubmit, busy }: { onCancel: () => void; onSaveDraft: () => void; onSubmit: () => void; busy?: string }) {
  return <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line-soft pt-4 sm:flex-row sm:justify-end">
    <button className="secondary-btn" onClick={onCancel}>Cancel</button>
    <button className="secondary-btn" onClick={onSaveDraft} disabled={!!busy}><Save size={14} /> Save Draft</button>
    <button className="primary-btn" onClick={onSubmit} disabled={!!busy}><Send size={14} /> Save & Submit</button>
    {busy && <span className="self-center text-[11.5px] font-semibold text-brand-500">{busy}…</span>}
  </div>
}

export function UnsavedChangesDialog({ open, onDiscard, onKeep }: { open: boolean; onDiscard: () => void; onKeep: () => void }) {
  if (!open) return null
  return <div className="modal-overlay"><div className="w-[min(440px,94vw)] overflow-hidden rounded-2xl border border-line bg-surface shadow-modal">
    <div className="flex items-center justify-between border-b border-line-soft px-5 py-4"><h3 className="text-[15px] font-bold text-ink">Discard unsaved changes?</h3><button className="icon-btn" onClick={onKeep}><X size={17} /></button></div>
    <p className="px-5 py-4 text-sm leading-relaxed text-body">You have unsaved changes in this form. Leaving now will discard them.</p>
    <div className="flex justify-end gap-2 border-t border-line-soft px-5 py-3.5"><button className="secondary-btn" onClick={onKeep}>Keep editing</button><button className="primary-btn danger-btn" onClick={onDiscard}>Discard changes</button></div>
  </div></div>
}
