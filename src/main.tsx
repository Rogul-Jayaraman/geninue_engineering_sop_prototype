import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Bell, Boxes, Check, ClipboardList, Cog, DraftingCompass, Factory, FileText, Files, LayoutDashboard, Lightbulb, LogOut, Menu, MoreHorizontal, Paintbrush, PanelLeftClose, PanelLeftOpen, PenTool, Receipt, Search, Settings, ShieldCheck, ShoppingCart, Truck, Workflow, Wrench, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { workflowService } from './services/workflowService'
import { STAGES, USERS, type WorkItem } from './data/mockData'
import ModulePage from './pages/ModulePage'
import DetailsPage from './pages/DetailsPage'
import CreatePage from './pages/CreatePage'
import JobOrders, { type JobsFilter } from './pages/JobOrders'
import Dashboard from './pages/Dashboard'
import { initials } from './ui'
import './styles.css'

interface NavItem { label: string; icon: LucideIcon; to: string }
const NAV: NavItem[] = [
  { label: 'RFQ', icon: FileText, to: '/list/rfq' },
  { label: 'Feasibility', icon: Lightbulb, to: '/list/feasibility' },
  { label: 'Quotation', icon: Receipt, to: '/list/quotation' },
  { label: 'Purchase Confirmation', icon: ShoppingCart, to: '/list/purchaseConfirmation' },
  { label: 'Design', icon: DraftingCompass, to: '/list/design' },
  { label: 'Drawing Approval', icon: PenTool, to: '/list/drawing' },
  { label: 'Manufacturing Planning', icon: ClipboardList, to: '/list/mfgplan' },
  { label: 'Machining', icon: Cog, to: '/list/machining' },
  { label: 'Quality', icon: ShieldCheck, to: '/list/quality' },
  { label: 'Surface Coating', icon: Paintbrush, to: '/list/coating' },
  { label: 'Assembly', icon: Wrench, to: '/list/assembly' },
  { label: 'Final QC', icon: BadgeCheck, to: '/list/finalqc' },
  { label: 'Dispatch', icon: Truck, to: '/list/dispatch' },
]
const INSIGHTS: NavItem[] = [
  { label: 'Job Orders', icon: Boxes, to: '/jobs' },
]
const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'Commercial', items: [...NAV.slice(0, 4), ...INSIGHTS] },
  { label: 'Engineering', items: NAV.slice(4, 6) },
  { label: 'Planning', items: NAV.slice(6, 7) },
  { label: 'Production', items: NAV.slice(7, 12) },
  { label: 'Logistics', items: NAV.slice(12, 13) },
]

export const MODULE_META: Record<string, { title: string; blurb: string }> = {
  rfq: { title: 'RFQ', blurb: 'Customer enquiries received — intake, triage and initial review.' },
  feasibility: { title: 'Feasibility', blurb: 'Engineering feasibility — complexity, risk and estimated cost.' },
  quotation: { title: 'Quotations', blurb: 'Commercial offers — price, lead time and terms.' },
  purchaseConfirmation: { title: 'Purchase Confirmations', blurb: 'Customer PO receipt — approve to generate the Job Order.' },
  design: { title: 'Design', blurb: 'Engineering design — revision, material and tolerance.' },
  drawing: { title: 'Drawing Approval', blurb: 'Drawing release & approval before manufacturing planning.' },
  mfgplan: { title: 'Manufacturing Planning', blurb: 'Process planning and readiness before production.' },
  machining: { title: 'Machining', blurb: 'Production floor — operations across three machines.' },
  quality: { title: 'Quality Checking', blurb: 'In-process inspection results and measurements.' },
  coating: { title: 'Surface Coating', blurb: 'Coating type, thickness and inspection.' },
  assembly: { title: 'Assembly', blurb: 'Assembly resources, workers and components.' },
  finalqc: { title: 'Final Quality', blurb: 'Final inspection before dispatch release.' },
  dispatch: { title: 'Dispatch', blurb: 'Packing, courier and dispatch.' },
}

function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => { const ml = window.matchMedia(q); const h = () => setM(ml.matches); ml.addEventListener('change', h); return () => ml.removeEventListener('change', h) }, [q])
  return m
}

function App() {
  const [items, setItems] = useState<WorkItem[]>([])
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [toast, setToast] = useState('')
  const [toastTone, setToastTone] = useState<'success' | 'error'>('success')
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width:900px)')
  useEffect(() => { workflowService.getAll().then(setItems) }, [])
  const refresh = () => workflowService.getAll().then(setItems)
  const showToast = (m: string, tone: 'success' | 'error' = 'success') => { setToast(m); setToastTone(tone); setTimeout(() => setToast(''), 3200) }
  const navigate = useNavigate()
  const openAny = (item: WorkItem) => { const base = item.kind === 'job' ? '/jobs' : `/list/${STAGES[item.stageIndex].key}`; navigate(`${base}/${item.id}`) }
  const createRecord = async (key: string, fields: Record<string, string>, files: string[], status: 'Draft' | 'Submitted') => {
    const stage = STAGES.find(s => s.key === key)!
    const created = await workflowService.createRecord(key, fields, status)
    if (files.length) for (const f of files) await workflowService.upload(created.id, f, created.owner)
    await refresh()
    navigate(`/list/${key}`)
    showToast(`${stage.name} ${created.id} ${status === 'Draft' ? 'saved as draft' : 'submitted'}`)
  }
  const upload = async (item: WorkItem, name: string) => { await workflowService.upload(item.id, name, 'Rohan Kumar'); await refresh(); showToast(`${name} uploaded to ${item.id}`) }
  const sp = new URLSearchParams(location.search)
  const jobsFilter: JobsFilter = (sp.get('filter') as JobsFilter) || (sp.get('search') ? (`search:${sp.get('search')}` as JobsFilter) : '')
  const title = titleFor(location.pathname)

  return <div className="h-screen overflow-hidden bg-canvas text-body">
    <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileNav} onClose={() => setMobileNav(false)} />
    <div className={`flex h-full flex-col transition-[padding] duration-300 ${isMobile ? 'pl-0' : (collapsed ? 'pl-[76px]' : 'pl-[250px]')}`}>
      <Topbar title={title} items={items} onSelect={openAny} onLogout={() => showToast('You have been signed out (demo)')} onMenu={() => setMobileNav(true)} />
      <main className="flex-1 overflow-y-auto px-4 pb-8 pt-6 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<PageWrap><Dashboard items={items} /></PageWrap>} />
            <Route path="/list/:key" element={<PageWrap><ModuleRoute items={items} /></PageWrap>} />
            <Route path="/list/:key/:id" element={<PageWrap><DetailsPage onChanged={refresh} onToast={showToast} /></PageWrap>} />
            <Route path="/jobs" element={<PageWrap><JobOrders items={items} preset={jobsFilter} onOpen={openAny} /></PageWrap>} />
            <Route path="/jobs/:id" element={<PageWrap><DetailsPage onChanged={refresh} onToast={showToast} /></PageWrap>} />
            <Route path="/create/:key" element={<PageWrap><CreatePage onCreate={createRecord} /></PageWrap>} />
            <Route path="/settings" element={<PageWrap><SettingsPage showToast={showToast} /></PageWrap>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
    <AnimatePresence>{toast && <motion.div className={`fixed bottom-6 left-1/2 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-semibold shadow-modal ${toastTone === 'error' ? 'border-danger-line bg-danger-soft text-danger' : 'border-success-line bg-success-soft text-success'}`} initial={{ opacity: 0, y: 16, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 12, x: '-50%' }}>{toastTone === 'error' ? <X size={16} /> : <Check size={16} />}{toast}</motion.div>}</AnimatePresence>
  </div>
}

function PageWrap({ children }: { children: ReactNode }) {
  return <motion.div initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: .18 }}>{children}</motion.div>
}

function ModuleRoute({ items }: { items: WorkItem[] }) {
  const { key = '' } = useParams()
  const meta = MODULE_META[key] || { title: 'List', blurb: '' }
  return <ModulePage items={items} title={meta.title} blurb={meta.blurb} />
}

function titleFor(path: string) {
  if (path === '/' || path === '') return 'Dashboard'
  const seg = path.split('/').filter(Boolean)
  if (seg[0] === 'list') return MODULE_META[seg[1]]?.title || 'List'
  if (seg[0] === 'jobs') return 'Job Orders'
  if (seg[0] === 'create') return 'New record'
  if (seg[0] === 'settings') return 'Settings'
  return 'Geninue'
}

const navRow = 'flex w-full items-center gap-3 rounded-lg px-3 py-[9px] text-[13px] font-medium text-muted transition hover:bg-hover hover:text-brand-500'
const navActive = 'bg-brand-50 font-semibold text-brand-500'

function Sidebar({ collapsed, setCollapsed, mobileOpen, onClose }: { collapsed: boolean; setCollapsed: (v: boolean) => void; mobileOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isMobile = useMediaQuery('(max-width:900px)')
  const showFull = !collapsed || isMobile
  const isActive = (to: string) => pathname === to || (to !== '/' && pathname.startsWith(to))
  const go = (to: string) => { navigate(to); onClose() }
  const row = (active: boolean) => `${navRow} ${active ? navActive : ''} ${showFull ? '' : 'justify-center px-0'}`
  return <>
    {mobileOpen && <div className="fixed inset-0 z-40 bg-[#2f2b3a99] backdrop-blur-[2px]" onClick={onClose} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-line bg-surface transition-all duration-300 ${isMobile ? (mobileOpen ? 'w-[250px] translate-x-0 shadow-[0_24px_60px_#241d3f38]' : 'w-[250px] -translate-x-full') : (collapsed ? 'w-[76px]' : 'w-[250px]')}`}>
      <div className={`flex h-16 flex-none items-center gap-3 ${showFull ? 'px-5' : 'justify-center'}`}>
        <div className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-brand-500 text-white shadow-[0_6px_16px_#6856be55]"><Boxes size={19} /></div>
        {showFull && <><span className="text-[15px] font-extrabold tracking-tight text-ink">Geninue</span><button className="icon-btn ml-auto hidden min-[901px]:inline-grid" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button></>}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
        <button className={row(pathname === '/')} onClick={() => go('/')}><LayoutDashboard size={18} />{showFull && 'Dashboard'}</button>
        {showFull ? GROUPS.map(g => <div key={g.label} className="mt-4"><span className="mb-1 block px-3 text-[9.5px] font-bold uppercase tracking-[0.14em] text-faint">{g.label}</span>{g.items.map(n => <button key={n.to} className={row(isActive(n.to))} onClick={() => go(n.to)}><n.icon size={18} />{n.label}</button>)}</div>) : NAV.concat(INSIGHTS).map(n => <button key={n.to} className={row(isActive(n.to))} onClick={() => go(n.to)}><n.icon size={18} /></button>)}
      </nav>
      <div className="flex-none border-t border-line-soft p-3">
        <button className={row(isActive('/settings'))} onClick={() => go('/settings')}><Settings size={18} />{showFull && 'Settings'}</button>
        <div className={`mt-2 flex items-center gap-3 rounded-lg px-2 py-2 ${showFull ? '' : 'justify-center'}`}>
          <div className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-brand-100 text-xs font-bold text-brand-500">RK</div>
          {showFull && <div className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold text-ink">Rohan Kumar</strong><small className="block text-[10.5px] text-muted">Sales Manager</small></div>}
          {showFull && <MoreHorizontal size={16} className="text-faint" />}
        </div>
      </div>
    </aside>
  </>
}

function Topbar({ title, items, onSelect, onLogout, onMenu }: { title: string; items: WorkItem[]; onSelect: (r: WorkItem) => void; onLogout: () => void; onMenu: () => void }) {
  const [q, setQ] = useState(''); const [focused, setFocused] = useState(false); const ref = useRef<HTMLInputElement>(null)
  const results = q.trim() ? items.filter(r => (r.id + r.project + r.customer + r.contact + r.owner).toLowerCase().includes(q.toLowerCase())).slice(0, 7) : []
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus() } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  return <header className="relative z-30 flex h-16 flex-none items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
    <button className="icon-btn min-[901px]:hidden" onClick={onMenu}><Menu size={20} /></button>
    <div className="hidden flex-1 items-center md:flex"><h1 className="text-[17px] font-bold text-ink">{title}</h1></div>
    <div className="relative ml-auto w-full max-w-[440px]">
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
      <input ref={ref} value={q} onChange={e => setQ(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 120)} placeholder="Search jobs, RFQs, customers, engineers…" className="h-10 w-full rounded-xl border border-line-strong bg-soft pl-10 pr-12 text-[13px] text-body outline-none transition placeholder:text-muted/70 focus:border-brand-300 focus:bg-surface focus:ring-3 focus:ring-brand-100" />
      <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[10px] text-faint sm:inline-block">⌘K</kbd>
      {focused && q.trim() && <div className="search-results">{results.length ? results.map(r => <button key={r.id} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition hover:bg-hover" onClick={() => { onSelect(r); setQ(''); setFocused(false) }}><div className="company-logo">{initials(r.project)}</div><div className="min-w-0"><strong className="block text-[12.5px] font-semibold text-ink">{r.id}</strong><span className="block truncate text-[10.5px] text-muted">{r.project} · {r.customer} · {STAGES[r.stageIndex].name}</span></div></button>) : <div className="px-3 py-4 text-center text-xs text-muted">No matching records</div>}</div>}
    </div>
    <div className="flex flex-none items-center gap-2"><button className="icon-btn relative"><Bell size={19} /><i className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" /></button><button className="secondary-btn" onClick={onLogout}><LogOut size={16} /><span className="hidden sm:inline">Logout</span></button></div>
  </header>
}

function SettingsPage({ showToast }: { showToast: (m: string) => void }) {
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState('Geninue Precision')
  const [desc, setDesc] = useState('Engineering SOP workflow — RFQ to dispatch, end to end.')
  const [team, setTeam] = useState(USERS.map(u => ({ ...u })))
  const [sla, setSla] = useState(STAGES.map(s => s.slaDays))
  const [notif, setNotif] = useState({ digest: true, overdue: true, approvals: true, reports: false })
  const roles = [...new Set(USERS.map(u => u.role))]
  const save = (msg: string) => { showToast(msg) }
  const tabCls = (k: string) => `rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${tab === k ? 'bg-brand-50 font-semibold text-brand-500' : 'text-muted hover:bg-hover hover:text-brand-500'}`
  const h2 = 'text-lg font-bold text-ink'
  const sub = 'mt-0.5 text-xs text-muted'
  return <section className="mx-auto max-w-[960px]"><div className="rounded-card border border-line bg-surface shadow-card md:flex">
    <div className="flex flex-none flex-col gap-0.5 border-b border-line-soft p-4 md:w-[220px] md:border-b-0 md:border-r"><b className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-faint">General</b>{[['profile', 'Workspace profile'], ['team', 'Team & roles'], ['stages', 'SOP stages'], ['notifications', 'Notifications']].map(([k, label]) => <button key={k} className={tabCls(k)} onClick={() => setTab(k)}>{label}</button>)}</div>
    <div className="min-w-0 flex-1 p-5 sm:p-6">
      {tab === 'profile' && <div className="grid gap-4"><div><h2 className={h2}>Workspace profile</h2><p className={sub}>Details used across your SOP workflow.</p></div><div className="flex items-center gap-3 rounded-xl border border-line-soft bg-soft p-4"><div className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-brand-500 text-white"><Boxes size={20} /></div><div className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold text-ink">{name}</strong><span className="block truncate text-xs text-muted">{desc}</span></div><button className="secondary-btn" onClick={() => save('Logo upload is not part of this demo')}>Change logo</button></div><div><h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Workspace name</h3><input value={name} onChange={e => setName(e.target.value)} /></div><div><h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Description</h3><input value={desc} onChange={e => setDesc(e.target.value)} /></div><div className="flex justify-end"><button className="primary-btn" onClick={() => save('Workspace profile saved')}>Save changes</button></div></div>}
      {tab === 'team' && <div className="grid gap-4"><div><h2 className={h2}>Team & roles</h2><p className={sub}>Owners and approvers assigned per stage.</p></div><div className="grid gap-1">{team.map((u, i) => <div className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-soft" key={u.id}><div className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-brand-100 text-xs font-bold text-brand-500">{u.initials}</div><div className="min-w-0 flex-1"><strong className="block truncate text-[13px] font-semibold text-ink">{u.name}</strong><span className="block text-[10.5px] text-muted">{u.id}</span></div><select className="w-auto" value={u.role} onChange={e => setTeam(prev => prev.map((x, j) => j === i ? { ...x, role: e.target.value } : x))}>{roles.map(r => <option key={r}>{r}</option>)}</select></div>)}</div><div className="flex justify-end"><button className="primary-btn" onClick={() => save('Team & roles saved')}>Save changes</button></div></div>}
      {tab === 'stages' && <div className="grid gap-4"><div><h2 className={h2}>SOP stages</h2><p className={sub}>13-step process from RFQ receipt to dispatch. Adjust SLA days per stage — the engine picks changes up without code changes.</p></div><div className="grid gap-1">{STAGES.map((s, i) => <div className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-soft" key={s.key}><div className="min-w-0 flex-1"><strong className="block truncate text-[13px] font-semibold text-ink">{s.seq + 1}. {s.name}</strong><span className="block text-[10.5px] text-muted">{s.group} · {s.role}</span></div><div className="flex items-center gap-1.5"><span className="text-[11px] text-muted">SLA</span><input className="w-16 text-center" type="number" min={1} value={sla[i]} onChange={e => setSla(prev => prev.map((v, j) => j === i ? Math.max(1, Number(e.target.value)) : v))} /><em className="not-italic text-[10.5px] text-faint">days</em></div></div>)}</div><div className="flex justify-end"><button className="primary-btn" onClick={() => save('SOP stage SLAs saved (demo — values shown are the live config)')}>Save changes</button></div></div>}
      {tab === 'notifications' && <div className="grid gap-4"><div><h2 className={h2}>Notifications</h2><p className={sub}>Choose what alerts you receive by email.</p></div>{[['digest', 'Daily digest', 'A summary of activity every morning at 8:00'], ['overdue', 'Overdue alerts', 'Immediate alert when a stage SLA is missed'], ['approvals', 'Approval requests', 'When a record is waiting for your approval'], ['reports', 'Weekly reports', 'Pipeline and throughput report every Monday']].map(([k, title, sub2]) => <div className="flex items-center justify-between gap-4 border-t border-line-soft py-3" key={k}><div><strong className="block text-[13px] font-semibold text-ink">{title}</strong><span className="block text-xs text-muted">{sub2}</span></div><button className={`relative h-6 w-11 flex-none rounded-full transition ${notif[k as keyof typeof notif] ? 'bg-brand-500' : 'bg-line-strong'}`} onClick={() => setNotif(prev => ({ ...prev, [k]: !prev[k as keyof typeof notif] }))}><i className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${notif[k as keyof typeof notif] ? 'left-[22px]' : 'left-0.5'}`} /></button></div>)}<div className="flex justify-end"><button className="primary-btn" onClick={() => save('Notification preferences saved')}>Save changes</button></div></div>}
    </div></div></section>
}

export default App
createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>)
