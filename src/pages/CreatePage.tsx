import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CUSTOMERS } from '../data/mockData'
import { CREATE_FORMS, type CreateFieldConfig } from '../stageConfig'
import { Field } from '../ui'
import { EditableTable, FileUpload, FormFooter, FormSection, PageHeader, UnsavedChangesDialog } from '../forms'

const VALIDATORS: Record<string, string> = { text: 'This field is required', number: 'Enter a number', select: 'Select an option', date: 'Pick a date', table: 'Add at least one item' }

function Control({ field, value, onChange }: { field: CreateFieldConfig; value: string; onChange: (v: string) => void }) {
  if (field.type === 'select') return <select value={value} onChange={e => onChange(e.target.value)}><option value="">—</option>{field.options?.map(o => <option key={o} value={o}>{o}</option>)}</select>
  if (field.type === 'textarea') return <textarea rows={3} value={value} onChange={e => onChange(e.target.value)} placeholder={field.placeholder} />
  if (field.type === 'date') return <input type="date" value={value} onChange={e => onChange(e.target.value)} />
  return <input type={field.type === 'number' ? 'number' : 'text'} value={value} onChange={e => onChange(e.target.value)} placeholder={field.placeholder} />
}

export default function CreatePage({ onCreate }: { onCreate: (key: string, fields: Record<string, string>, files: string[], status: 'Draft' | 'Submitted') => void }) {
  const { key = '' } = useParams()
  const navigate = useNavigate()
  const cfg = CREATE_FORMS[key] || CREATE_FORMS.rfq
  const customer = useMemo(() => CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)].name, [])
  const [vals, setVals] = useState<Record<string, string>>({})
  const [rows, setRows] = useState<Record<string, string>[]>([])
  const [files, setFiles] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [dirty, setDirty] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const listPath = `/list/${key}`
  const markDirty = () => setDirty(true)
  const pendingLeave = useRef('')
  const set = (k: string, v: string) => { setVals(f => ({ ...f, [k]: v })); markDirty() }
  const leave = (to: string) => { if (dirty) { setConfirmDiscard(true); pendingLeave.current = to } else navigate(to) }

  const fields = cfg.fields
  const general = fields.filter(f => f.section === 'general')
  const stage = fields.filter(f => f.section === 'stage')
  const tableField = stage.find(f => f.type === 'table')

  const submit = (status: 'Draft' | 'Submitted') => {
    const errs: Record<string, string> = {}
    fields.forEach(f => {
      if (!f.required) return
      const v = f.type === 'table' ? rows.length && rows.some(r => r[String(f.columns?.[0]?.key || 'description')]?.trim()) : vals[f.key]?.trim()
      if (!v) errs[f.key] = VALIDATORS[f.type] || 'Required'
    })
    setErrors(errs)
    if (Object.keys(errs).length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setBusy(status === 'Draft' ? 'Saving draft' : 'Submitting')
    const fieldVals: Record<string, string> = { ...vals, customer: vals.customer || customer }
    if (tableField) fieldVals[tableField.key] = JSON.stringify(rows)
    onCreate(key, fieldVals, files, status)
  }

  return <section className="mx-auto max-w-[1000px]">
    <PageHeader eyebrow={`New ${cfg.title.replace('Create ', '').toLowerCase()}`} title={cfg.title} blurb={cfg.blurb} onBack={() => leave(listPath)} />
    <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="grid gap-6">
        <FormSection title="General Information" sub="Core details for this record.">
          <div className="grid gap-4 sm:grid-cols-2">
            {general.map(f => <Field key={f.key} label={f.label} error={errors[f.key]}><Control field={f} value={vals[f.key] || ''} onChange={v => set(f.key, v)} /></Field>)}
          </div>
        </FormSection>
        {stage.length > 0 && <FormSection title="Stage Information" sub={`Details specific to ${cfg.title.replace('Create ', '').toLowerCase()}.`}>
          <div className="grid gap-4 sm:grid-cols-2">
            {stage.filter(f => f.type !== 'table').map(f => <Field key={f.key} label={f.label} error={errors[f.key]}><Control field={f} value={vals[f.key] || ''} onChange={v => set(f.key, v)} /></Field>)}
            {tableField && <div className="sm:col-span-2"><Field label={tableField.label} error={errors[tableField.key]}><EditableTable columns={tableField.columns || []} value={rows} onChange={r => { setRows(r); markDirty() }} /></Field></div>}
          </div>
        </FormSection>}
        <FormSection title="Attachments" sub="Reference files for this record.">
          <FileUpload value={files} onChange={f => { setFiles(f); markDirty() }} />
        </FormSection>
        <FormFooter onCancel={() => leave(listPath)} onSaveDraft={() => submit('Draft')} onSubmit={() => submit('Submitted')} busy={busy} />
      </div>
    </div>
    <UnsavedChangesDialog open={confirmDiscard} onKeep={() => setConfirmDiscard(false)} onDiscard={() => { setConfirmDiscard(false); navigate(pendingLeave.current || listPath) }} />
  </section>
}