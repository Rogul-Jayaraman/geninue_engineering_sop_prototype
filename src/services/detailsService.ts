import { mockItems, STAGES, USERS, KIND_STAGES, type Doc, type WorkItem, type StageAction, type Activity, type ActivityKind, type AuditEntry, type Priority } from '../data/mockData'
import { applyAction, makeAudit, stageState, isOverdue, doHandoff } from './workflowService'
import type { Issue, IssueSeverity, IssueStatus, Review, ReviewDecision } from '../data/mockData'

const DAY = 86400000
const ACTOR = 'Rohan Kumar'
const delay = (ms: number) => new Promise(res => setTimeout(res, ms))
const FAIL_RATE = 0.06
const maybeFail = () => { if (Math.random() < FAIL_RATE) throw new Error('Simulated network failure — please retry') }

const find = (id: string): WorkItem | undefined => mockItems.find(x => x.id === id)
const persist = (u: WorkItem) => { const i = mockItems.findIndex(x => x.id === u.id); if (i >= 0) mockItems[i] = u; else mockItems.unshift(u) }
const iso = (ms: number) => new Date(ms).toISOString()
const nowIso = () => new Date().toISOString()
const roleUser = (stageIndex: number) => USERS.find(u => u.role === STAGES[stageIndex].role)
const initialsFor = (name: string) => USERS.find(u => u.name === name)?.initials || name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

const IP_POOL = ['192.168.1.24', '192.168.1.71', '10.20.4.18', '10.20.4.55', '172.16.8.9', '192.168.3.112']
const DEVICE_POOL = ['Chrome / Windows 11', 'Chrome / macOS', 'Edge / Windows 11', 'Safari / iPadOS', 'Chrome / Android', 'Firefox / Windows 11']

export interface WorkflowState {
  stage: typeof STAGES[number]
  state: 'done' | 'current' | 'pending' | 'rework' | 'overdue'
  owner: string
  completedAt?: string
  durationDays?: number
  comment?: string
}
export interface AuditViewRow {
  id: string; date: string; time: string; user: string; action: string; prev: string; next: string; ip: string; device: string; iteration: number
}
export interface SlaInfo { estimatedDays: number; actualDays: number; remainingDays: number; delayedDays: number; stageDue: string; overallDue: string; color: 'green' | 'yellow' | 'red' }
export interface JobDetailsPayload {
  item: WorkItem
  workflow: WorkflowState[]
  progress: number
  sla: SlaInfo
  documents: Doc[]
  activity: Activity[]
  audit: AuditViewRow[]
  chain: { rfq?: WorkItem; feasibility?: WorkItem; quotation?: WorkItem; confirmation?: WorkItem }
  remainingStages: number
}

export function buildWorkflow(item: WorkItem): WorkflowState[] {
  const ks = KIND_STAGES[item.kind]
  const stageAudit: Record<string, AuditEntry[]> = {}
  item.audit.forEach(e => { (stageAudit[e.stage] = stageAudit[e.stage] || []).push(e) })
  const doneStages = ks.map(i => i < item.stageIndex)
  const nextMarkerAt = (i: number): string => {
    for (let j = i + 1; j < ks.length; j++) if (doneStages[j]) {
      const a = approvalAt(stageAudit[STAGES[ks[j]].name] || []); if (a) return a
    }
    return item.stageEnteredAt || nowIso()
  }
  const approvalAt = (ents: AuditEntry[]) => {
    for (let k = ents.length - 1; k >= 0; k--) {
      const a = ents[k].action
      if (a === 'Approved' || a === 'Approved & advanced' || a === 'Completed') return ents[k].at
    }
    return undefined
  }
  return ks.map(i => {
    const s = STAGES[i]
    const ents = stageAudit[s.name] || []
    const completedAt = approvalAt(ents)
    const owner = i === item.stageIndex ? item.owner : completedAt ? (ents.find(e => e.at === completedAt)?.by || roleUser(i)?.name || s.role) : (roleUser(i)?.name || s.role)
    const durationDays = completedAt ? Math.max(0, Math.round(((new Date(nextMarkerAt(i)).getTime() - new Date(completedAt).getTime()) / DAY) * 10) / 10) : undefined
    const last = ents[ents.length - 1]
    return { stage: s, state: stageState(item, i), owner, completedAt, durationDays, comment: last?.note }
  })
}

export function buildSla(item: WorkItem): SlaInfo {
  const ks = KIND_STAGES[item.kind]
  const pos = Math.max(0, ks.indexOf(item.stageIndex))
  const estimatedDays = ks.slice(pos).reduce((a, si) => a + STAGES[si].slaDays, 0)
  const nowMs = Date.now()
  const actualDays = Math.max(0, Math.round(((nowMs - new Date(item.startedAt).getTime()) / DAY) * 10) / 10)
  const stageDueMs = new Date(item.slaDue).getTime()
  const remainingDays = Math.ceil((stageDueMs - nowMs) / DAY)
  const delayedDays = Math.max(0, -remainingDays)
  const overallDue = item.completedAt ? new Date(item.completedAt).getTime() : nowMs + estimatedDays * DAY
  const color = item.status === 'Completed' ? 'green' : isOverdue(item) ? 'red' : remainingDays <= 1 ? 'yellow' : actualDays > estimatedDays ? 'yellow' : 'green'
  return { estimatedDays, actualDays, remainingDays, delayedDays, stageDue: item.slaDue, overallDue: iso(overallDue), color }
}

function chainFor(item: WorkItem) {
  const chain: { rfq?: WorkItem; feasibility?: WorkItem; quotation?: WorkItem; confirmation?: WorkItem } = {}
  let cur: WorkItem | undefined = item
  while (cur) {
    if (cur.kind === 'rfq') chain.rfq = cur
    else if (cur.kind === 'feasibility') chain.feasibility = cur
    else if (cur.kind === 'quotation') chain.quotation = cur
    else if (cur.kind === 'purchaseConfirmation') chain.confirmation = cur
    cur = cur.parentId ? find(cur.parentId) : undefined
  }
  return chain
}

function activityFromAudit(action: string): { kind: ActivityKind; text: string } {
  if (action === 'Draft') return { kind: 'created', text: 'Record opened as draft' }
  if (action === 'Submitted for approval') return { kind: 'submit', text: 'Submitted for approval' }
  if (action === 'Approved & advanced' || action === 'Approved') return { kind: 'approve', text: 'Stage approved and advanced' }
  if (action === 'Completed') return { kind: 'approve', text: 'Workflow completed' }
  if (action.includes('Rejected')) return { kind: 'reject', text: action }
  if (action === 'Requested changes') return { kind: 'return', text: 'Changes requested' }
  if (action === 'Rework raised') return { kind: 'reject', text: 'Rework raised' }
  if (action === 'Put on hold') return { kind: 'hold', text: 'Put on hold' }
  if (action === 'Resumed work') return { kind: 'resume', text: 'Work resumed' }
  if (action === 'Cancelled') return { kind: 'status', text: 'Order cancelled' }
  if (action.startsWith('Document uploaded')) return { kind: 'upload', text: action }
  if (action.startsWith('Document deleted')) return { kind: 'status', text: action }
  if (action === 'Stage data updated') return { kind: 'edit', text: 'Stage form data updated' }
  if (action.startsWith('Assigned to')) return { kind: 'assign', text: action }
  if (action.startsWith('Priority updated') || action.startsWith('SLA due updated')) return { kind: 'edit', text: action }
  if (action.startsWith('Created from')) return { kind: 'system', text: action }
  if (action.startsWith('Operation')) return { kind: 'status', text: action }
  if (action === 'In progress') return { kind: 'status', text: 'Work started at this stage' }
  return { kind: 'status', text: action }
}

const PAD_POOL: { kind: ActivityKind; text: string }[] = [
  { kind: 'status', text: 'Material received and dimension-checked' },
  { kind: 'assign', text: 'Work order released to production floor' },
  { kind: 'status', text: 'Fixture setup completed on Machining 1' },
  { kind: 'status', text: 'First article inspection in progress' },
  { kind: 'status', text: 'Coating thickness verified on 3 samples' },
  { kind: 'system', text: 'SLA reminder: due within 24 hours' },
  { kind: 'status', text: 'Packing list generated' },
  { kind: 'edit', text: 'Delivery date reconfirmed with customer' },
  { kind: 'status', text: 'Operator sign-off completed for OP20' },
  { kind: 'system', text: 'Report exported by ' },
  { kind: 'status', text: 'Tolerance re-verified against GD&T note' },
  { kind: 'upload', text: 'Inspection images attached to quality record' },
]

export function buildActivity(item: WorkItem): Activity[] {
  const out: Activity[] = []
  let n = 0
  item.audit.forEach(e => { const m = activityFromAudit(e.action); out.push({ id: `a${n++}`, at: e.at, by: e.by, kind: m.kind, text: m.text }) })
  item.documents.forEach(d => out.push({ id: `d${n++}`, at: d.at, by: d.by, kind: 'upload', text: `Document uploaded — ${d.name}` }))
  const start = new Date(item.startedAt).getTime()
  const end = Math.min(new Date(item.completedAt || nowIso()).getTime(), Date.now())
  const hash = item.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  for (let p = 0; out.length < 12 && p < PAD_POOL.length; p++) {
    const seed = PAD_POOL[(hash + p * 3) % PAD_POOL.length]
    const at = iso(start + (end - start) * ((hash + p * 7) % 10) / 10)
    out.push({ id: `p${n++}`, at, by: roleUser(p % STAGES.length)?.name || ACTOR, kind: seed.kind, text: seed.text })
  }
  return out.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
}

function auditPrevNext(e: AuditEntry, item: WorkItem): [string, string] {
  const a = e.action
  if (a === 'Draft') return ['—', 'Draft']
  if (a === 'Submitted for approval') return ['In Progress', 'Waiting Approval']
  if (a === 'Approved & advanced' || a === 'Approved') return ['Waiting Approval', 'Approved']
  if (a === 'Completed') return ['Waiting Approval', 'Completed']
  if (a === 'Rejected — returned to previous stage') return ['Waiting Approval', `Rework — iteration ${e.iteration}`]
  if (a === 'Rejected') return ['Waiting Approval', 'Rejected']
  if (a === 'Requested changes') return ['Waiting Approval', 'Returned']
  if (a === 'Rework raised') return ['In Progress', 'Rework']
  if (a === 'Put on hold') return ['In Progress', 'On Hold']
  if (a === 'Resumed work') return ['On Hold', 'In Progress']
  if (a === 'Cancelled') return ['Active', 'Cancelled']
  if (a.startsWith('Document uploaded')) { const cnt = item.documents.filter(d => new Date(d.at).getTime() <= new Date(e.at).getTime()).length; return [`${cnt - 1} docs`, `${cnt} docs`] }
  if (a.startsWith('Document deleted')) return ['2 docs', '1 doc']
  if (a.startsWith('Assigned to')) return ['Owner', a.slice('Assigned to '.length)]
  if (a.startsWith('Priority updated')) { const m = a.match(/— (.+?) → (.+)/); return m ? [m[1], m[2]] : ['—', 'Updated'] }
  if (a.startsWith('SLA due updated')) return ['—', 'Due date updated']
  if (a === 'Stage data updated') return ['—', 'Fields updated']
  if (a.startsWith('Operation')) { const m = a.match(/→ (.+)$/); return ['Queued', m ? m[1] : 'Updated'] }
  if (a === 'In progress') return ['Draft', 'In Progress']
  if (a.startsWith('Created from')) return ['—', 'Created']
  return ['—', a]
}

export function buildAudit(item: WorkItem): AuditViewRow[] {
  return item.audit.map((e, i) => {
    const [prev, next] = auditPrevNext(e, item)
    return {
      id: e.id, date: e.at.slice(0, 10), time: e.at.slice(11, 16), user: e.by, action: e.action, prev, next,
      ip: IP_POOL[i % IP_POOL.length], device: DEVICE_POOL[i % DEVICE_POOL.length], iteration: e.iteration,
    }
  })
}

export function buildPayload(id: string): JobDetailsPayload {
  const item = find(id)
  if (!item) throw new Error('Job order not found')
  const ks = KIND_STAGES[item.kind]
  const pos = Math.max(0, ks.indexOf(item.stageIndex))
  const progress = item.status === 'Completed' ? 100 : Math.round((pos / Math.max(1, ks.length - 1)) * 100)
  return {
    item,
    workflow: buildWorkflow(item),
    progress,
    sla: buildSla(item),
    documents: item.documents,
    activity: buildActivity(item),
    audit: buildAudit(item),
    chain: chainFor(item),
    remainingStages: Math.max(0, ks[ks.length - 1] - item.stageIndex),
  }
}

const finish = async (id: string): Promise<JobDetailsPayload> => { await delay(140 + Math.random() * 240); return buildPayload(id) }

export async function getJobDetails(id: string): Promise<JobDetailsPayload> {
  await delay(360 + Math.random() * 420)
  maybeFail()
  return buildPayload(id)
}

export async function getStageDetails(id: string, stageIndex: number) {
  await delay(200)
  return buildPayload(id).workflow[stageIndex]
}

export const detailsService = {
  getJobDetails,
  getStageDetails,
  buildPayload,

  async approveStage(id: string, note?: string, signature?: string) { applyAction(find(id)!, 'Approve', ACTOR, note, signature); return finish(id) },
  async moveNextStage(id: string, note?: string, signature?: string) { applyAction(find(id)!, 'Approve', ACTOR, note, signature); return finish(id) },
  async submitStage(id: string, note?: string, signature?: string) { applyAction(find(id)!, 'Submit', ACTOR, note, signature); return finish(id) },
  async returnStage(id: string, note?: string, signature?: string) { applyAction(find(id)!, 'Return', ACTOR, note, signature); return finish(id) },
  async holdStage(id: string, note?: string) { applyAction(find(id)!, 'Hold', ACTOR, note); return finish(id) },
  async resumeStage(id: string, note?: string) { applyAction(find(id)!, 'Resume', ACTOR, note); return finish(id) },
  async cancelStage(id: string, note?: string) { applyAction(find(id)!, 'Cancel', ACTOR, note); return finish(id) },

  async rejectStage(id: string, opts: { note?: string; signature?: string; returnTo?: number; responsible?: string }) {
    const item = find(id)!
    const snap = { ...item }
    const prev = opts.returnTo != null ? Math.min(Math.max(0, Math.round(opts.returnTo)), item.stageIndex) : Math.max(0, item.stageIndex - 1)
    const rewind = prev < item.stageIndex
    const owner = opts.responsible || item.owner
    const updated: WorkItem = {
      ...item, owner, initials: initialsFor(owner),
      status: rewind ? 'Rework' : 'Rejected',
      iteration: item.iteration + 1,
      stageIndex: prev,
      stageEnteredAt: nowIso(),
      slaDue: iso(Date.now() + STAGES[prev].slaDays * DAY),
      audit: [...item.audit, makeAudit(snap, rewind ? 'Rejected — returned to previous stage' : 'Rejected', ACTOR, opts.note, opts.signature)],
    }
    persist(updated)
    return finish(id)
  },

  async assignEngineer(id: string, name: string) {
    const item = find(id)!
    const snap = { ...item }
    persist({ ...item, owner: name, initials: initialsFor(name), audit: [...item.audit, makeAudit(snap, `Assigned to ${name}`, ACTOR)] })
    return finish(id)
  },

  async updateStageData(id: string, patch: Record<string, string>, by = ACTOR) {
    const item = find(id)!
    Object.assign(item.data, patch)
    item.audit.push(makeAudit({ ...item }, 'Stage data updated', by))
    return finish(id)
  },

  async uploadDocument(id: string, name: string, by = ACTOR) {
    const item = find(id)!
    const version = item.documents.filter(d => d.name === name).length + 1
    item.documents.push({ id: `${item.id}-d${item.documents.length + 1}`, name, size: `${(0.3 + Math.random() * 4).toFixed(1)} MB`, at: nowIso(), by, version })
    item.audit.push(makeAudit({ ...item }, `Document uploaded — ${name}`, by))
    return finish(id)
  },

  async deleteDocument(id: string, docId: string, by = ACTOR) {
    const item = find(id)!
    const doc = item.documents.find(d => d.id === docId)
    if (!doc) throw new Error('Document not found')
    item.documents = item.documents.filter(d => d.id !== docId)
    item.audit.push(makeAudit({ ...item }, `Document deleted — ${doc.name}`, by))
    return finish(id)
  },

  async handoff(id: string, note?: string, by = ACTOR) {
    const item = find(id)!
    doHandoff(item, by, note)
    return finish(id)
  },

  async addIssue(id: string, input: { title: string; severity: IssueSeverity; description: string; assignedTo: string }) {
    const item = find(id)!
    const issue: Issue = { id: `${id}-i${item.issues.length + 1}`, title: input.title, severity: input.severity, description: input.description || input.title, assignedTo: input.assignedTo || item.owner, status: 'Open', at: nowIso(), by: ACTOR }
    item.issues.push(issue)
    item.audit.push(makeAudit({ ...item }, `Issue logged — ${issue.title}`, ACTOR))
    return finish(id)
  },

  async updateIssue(id: string, issueId: string, patch: Partial<Pick<Issue, 'title' | 'severity' | 'description' | 'assignedTo'>>) {
    const item = find(id)!
    const issue = item.issues.find(x => x.id === issueId)
    if (!issue) throw new Error('Issue not found')
    Object.assign(issue, patch)
    item.audit.push(makeAudit({ ...item }, `Issue updated — ${issue.title}`, ACTOR))
    return finish(id)
  },

  async setIssueStatus(id: string, issueId: string, status: IssueStatus) {
    const item = find(id)!
    const issue = item.issues.find(x => x.id === issueId)
    if (!issue) throw new Error('Issue not found')
    issue.status = status
    item.audit.push(makeAudit({ ...item }, `Issue ${issue.title} → ${status}`, ACTOR))
    return finish(id)
  },

  async addReview(id: string, input: { topic: string; reviewer: string; comment: string; decision: ReviewDecision }) {
    const item = find(id)!
    const review: Review = { id: `${id}-r${item.reviews.length + 1}`, topic: input.topic, reviewer: input.reviewer || ACTOR, comment: input.comment || '', decision: input.decision, at: nowIso() }
    item.reviews.push(review)
    item.audit.push(makeAudit({ ...item }, `Review added — ${review.topic} (${review.decision})`, ACTOR))
    return finish(id)
  },

  async updateReview(id: string, reviewId: string, patch: Partial<Pick<Review, 'topic' | 'comment' | 'decision'>>) {
    const item = find(id)!
    const review = item.reviews.find(x => x.id === reviewId)
    if (!review) throw new Error('Review not found')
    Object.assign(review, patch)
    item.audit.push(makeAudit({ ...item }, `Review updated — ${review.topic}`, ACTOR))
    return finish(id)
  },

  async deleteReview(id: string, reviewId: string) {
    const item = find(id)!
    const review = item.reviews.find(x => x.id === reviewId)
    if (!review) throw new Error('Review not found')
    item.reviews = item.reviews.filter(x => x.id !== reviewId)
    item.audit.push(makeAudit({ ...item }, `Review deleted — ${review.topic}`, ACTOR))
    return finish(id)
  },

  async addComment(id: string, text: string, by = ACTOR) {
    const item = find(id)!
    const comment = { id: `${id}-c${item.comments.length + 1}`, text: text.trim(), by, at: nowIso() }
    item.comments.push(comment)
    return finish(id)
  },

  async deleteComment(id: string, commentId: string) {
    const item = find(id)!
    item.comments = item.comments.filter(c => c.id !== commentId)
    return finish(id)
  },

  async generate(id: string, name: string, by = ACTOR) {
    const item = find(id)!
    const version = item.documents.filter(d => d.name === name).length + 1
    item.documents.push({ id: `${item.id}-d${item.documents.length + 1}`, name, size: `${(0.3 + Math.random() * 4).toFixed(1)} MB`, at: nowIso(), by, version })
    item.audit.push(makeAudit({ ...item }, `Generated — ${name}`, by))
    return finish(id)
  },

  async updatePriority(id: string, priority: Priority) {
    const item = find(id)!
    const snap = { ...item }
    persist({ ...item, priority, audit: [...item.audit, makeAudit(snap, `Priority updated — ${item.priority} → ${priority}`, ACTOR)] })
    return finish(id)
  },

  async updateDueDate(id: string, dueDate: string) {
    const item = find(id)!
    const snap = { ...item }
    persist({ ...item, slaDue: dueDate, audit: [...item.audit, makeAudit(snap, `SLA due updated — ${snap.slaDue.slice(0, 10)} → ${dueDate.slice(0, 10)}`, ACTOR)] })
    return finish(id)
  },

  async op(id: string, opId: string, patch: Partial<{ status: string; start: string; end: string }>, by = ACTOR) {
    const item = find(id)!
    const o = item.operations.find(x => x.id === opId)
    if (!o) throw new Error('Operation not found')
    Object.assign(o, patch)
    item.audit.push(makeAudit({ ...item }, `Operation ${o.op} → ${patch.status || 'updated'}`, by))
    return finish(id)
  },

  async generateReport(id: string): Promise<{ filename: string; content: string }> {
    await delay(500)
    const p = buildPayload(id)
    const i = p.item
    const c = p.chain
    const lines = [
      'GENINUE ENGINEERING — JOB ORDER REPORT', '='.repeat(50), '',
      `Job order        : ${i.id}`, `Customer         : ${i.customer} (${i.contact})`,
      `Part name        : ${i.project}`, `Drawing          : ${i.data.drawingNumber || '—'}`,
      `Material         : ${i.material}`, `Quantity         : ${i.qty} units`,
      `Order value      : ₹ ${i.value.toLocaleString('en-IN')}`, `Priority         : ${i.priority}`,
      '', 'WORKFLOW', '-'.repeat(50),
      `Current stage    : ${STAGES[i.stageIndex].seq + 1}. ${STAGES[i.stageIndex].name} (${STAGES[i.stageIndex].group})`,
      `Current owner    : ${i.owner}`, `Status           : ${i.status}`, `Iteration        : ${i.iteration}`,
      `Progress         : ${p.progress}%`, `Remaining stages : ${p.remainingStages}`,
      '', 'LINKED RECORDS', '-'.repeat(50),
      `RFQ                    : ${c.rfq?.id || '—'}`,
      `Feasibility            : ${c.feasibility?.id || '—'}`,
      `Quotation              : ${c.quotation?.id || '—'}`,
      `Purchase confirmation  : ${c.confirmation?.id || '—'}`,
      '', 'SCHEDULE', '-'.repeat(50),
      `Created          : ${i.startedAt.slice(0, 10)}`, `Stage SLA due    : ${i.slaDue.slice(0, 10)}`,
      `Expected finish  : ${p.sla.overallDue.slice(0, 10)}`, `Est. remaining   : ${p.sla.estimatedDays} days`,
      `Actual elapsed   : ${p.sla.actualDays} days`,
      '', 'DOCUMENTS', '-'.repeat(50),
      ...(i.documents.length ? i.documents.map(d => `- ${d.name} (${d.size}, v${d.version || 1}, ${d.by})`) : ['- none']),
      '', 'ACTIVITY', '-'.repeat(50),
      ...p.activity.slice(-12).map(a => `- ${a.at.slice(0, 16)}  ${a.by}: ${a.text}`),
      '', 'Generated by Geninue ERP demo — simulated output.',
    ]
    return { filename: `${i.id}-report.txt`, content: lines.join('\n') }
  },
}
