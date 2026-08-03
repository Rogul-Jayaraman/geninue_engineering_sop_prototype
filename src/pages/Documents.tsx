import { useMemo, useState } from 'react'
import { FileText, FolderOpen, Search, UploadCloud } from 'lucide-react'
import type { WorkItem } from '../data/mockData'
import { KIND_LABEL } from '../data/mockData'
import { DocRow, EmptyState, downloadDoc, fmtDateTime } from '../ui'

const TYPES = ['All', 'PDF', 'CAD', 'Excel', 'Image'] as const
const extOf = (name: string) => { const e = name.split('.').pop()?.toLowerCase() || ''; if (e === 'pdf') return 'PDF'; if (['step', 'stp', 'dwg', 'dxf', 'nc', 'iges'].includes(e)) return 'CAD'; if (['xlsx', 'xls', 'csv'].includes(e)) return 'Excel'; if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(e)) return 'Image'; return 'PDF' }

export default function Documents({ items, onUpload, onOpen }: { items: WorkItem[]; onUpload: (item: WorkItem, name: string) => void; onOpen: (i: WorkItem) => void }) {
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('All')
  const [type, setType] = useState<string>('All')
  const withDocs = useMemo(() => items.filter(i => i.documents.length), [items])
  const rows = useMemo(() => withDocs.filter(i => (kind === 'All' || KIND_LABEL[i.kind] === kind)
    && i.documents.some(d => (type === 'All' || extOf(d.name) === type)
      && (!search.trim() || (d.name + i.id + i.project + i.customer).toLowerCase().includes(search.toLowerCase())))), [withDocs, kind, type, search])
  const count = rows.reduce((n, i) => n + i.documents.length, 0)
  const fileInput = (item: WorkItem) => { const inp = document.createElement('input'); inp.type = 'file'; inp.onchange = () => { const f = inp.files?.[0]; if (f) onUpload(item, f.name) }; inp.click() }
  const pillCls = (active: boolean) => `rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${active ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong bg-surface text-muted hover:border-brand-300 hover:text-brand-500'}`
  return <section className="mx-auto max-w-[1400px]">
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-accent">Document control</div><h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-[27px]">Documents</h1><p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">Central repository — RFQ, quotation, PO, drawings, BOM, cylinder lists, process sheets and inspection reports.</p></div>
      <div className="flex flex-wrap items-center gap-1.5"><span className="rounded-lg bg-brand-100 px-2.5 py-1.5 text-[10.5px] font-bold text-brand-500">{count} files</span><span className="rounded-lg bg-brand-100 px-2.5 py-1.5 text-[10.5px] font-bold text-brand-500">{withDocs.length} records</span></div>
    </div>
    <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full max-w-[340px]"><Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search file, job, project or customer…" className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-[13px] text-body outline-none transition placeholder:text-muted/70 focus:border-brand-300 focus:ring-3 focus:ring-brand-100" /></div>
      <div className="flex flex-wrap items-center gap-1.5">{['All', 'RFQ', 'Feasibility', 'Quotation', 'Purchase confirmation', 'Job order'].map(k => <button key={k} className={pillCls(kind === k)} onClick={() => setKind(k)}>{k === 'All' ? 'All records' : k}</button>)}</div>
      <div className="flex flex-wrap items-center gap-1">{TYPES.map(t => <button key={t} className={pillCls(type === t)} onClick={() => setType(type === t ? 'All' : t)}>{t}</button>)}</div>
    </div>
    <div className="grid gap-4">{rows.map(i => { const docs = i.documents.filter(d => (type === 'All' || extOf(d.name) === type) && (!search.trim() || (d.name + i.project + i.customer).toLowerCase().includes(search.toLowerCase()))); if (!docs.length) return null; return <section className="rounded-card border border-line bg-surface shadow-card" key={i.id}><div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4"><button className="ghost-btn text-sm font-bold text-ink" onClick={() => onOpen(i)}><FolderOpen size={15} /> {i.id} — {i.project} <em className="not-italic text-[10px] font-medium text-muted">{KIND_LABEL[i.kind]} · {i.customer}</em></button><button className="ghost-btn" onClick={() => fileInput(i)}><UploadCloud size={14} /> Upload to {i.id}</button></div>
        {docs.map(d => <DocRow key={d.id} doc={d} onPreview={p => alert(`${p.name}\n\n${p.size} · uploaded by ${p.by} · ${fmtDateTime(p.at)}\n\nPreview is simulated in this demo.`)} />)}
      </section> })}
      {!rows.length && <EmptyState icon={<FileText size={20} />} title="No documents match" sub="Try another filter — or upload files from any department page." />}
    </div>
  </section>
}
