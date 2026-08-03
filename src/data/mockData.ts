export type Status = 'Draft' | 'Submitted' | 'Pending' | 'In Progress' | 'Waiting Approval' | 'Approved' | 'Rejected' | 'Returned' | 'Rework' | 'Completed' | 'Cancelled' | 'On Hold' | 'Overdue'
export type Priority = 'High' | 'Medium' | 'Low'
export type Kind = 'rfq' | 'feasibility' | 'quotation' | 'purchaseConfirmation' | 'job'
export type StageAction = 'Submit' | 'Approve' | 'Reject' | 'Return' | 'Rework' | 'Advance' | 'Hold' | 'Resume' | 'Cancel'

export interface WorkflowStage {
  key: string
  name: string
  seq: number
  slaDays: number
  group: string
  role: string
  actions: StageAction[]
  subSteps?: string[]
}

export interface AuditEntry { id: string; at: string; stage: string; action: string; by: string; note?: string; iteration: number; signature?: string }
export interface Doc { id: string; name: string; size: string; at: string; by: string; version?: number }
export type OpStatus = 'Queued' | 'In Progress' | 'Done'
export interface MachiningOp { id: string; op: string; machine: string; operator: string; start?: string; end?: string; status: OpStatus }
export type ActivityKind = 'created' | 'comment' | 'upload' | 'approve' | 'reject' | 'return' | 'assign' | 'edit' | 'submit' | 'hold' | 'resume' | 'status' | 'system'
export interface Activity { id: string; at: string; by: string; kind: ActivityKind; text: string }
export type IssueSeverity = 'Low' | 'Medium' | 'High' | 'Critical'
export type IssueStatus = 'Open' | 'Resolved' | 'Closed'
export interface Issue { id: string; title: string; severity: IssueSeverity; description: string; assignedTo: string; status: IssueStatus; at: string; by: string }
export type ReviewDecision = 'Approved' | 'Rejected' | 'Need Changes'
export interface Review { id: string; topic: string; reviewer: string; comment: string; decision: ReviewDecision; at: string }
export interface Comment { id: string; at: string; by: string; text: string }

export interface WorkItem {
  id: string
  kind: Kind
  parentId?: string
  customer: string
  contact: string
  project: string
  priority: Priority
  value: number
  qty: number
  material: string
  stageIndex: number
  status: Status
  iteration: number
  owner: string
  initials: string
  startedAt: string
  stageEnteredAt: string
  slaDue: string
  completedAt?: string
  documents: Doc[]
  audit: AuditEntry[]
  note: string
  data: Record<string, string>
  operations: MachiningOp[]
  issues: Issue[]
  reviews: Review[]
  comments: Comment[]
}

export interface StageFieldConfig {
  key: string
  label: string
  type: 'text' | 'number' | 'textarea' | 'select' | 'date'
  options?: string[]
  unit?: string
  placeholder?: string
  readonly?: boolean
}
export interface StagePageConfig {
  key: string
  title: string
  blurb: string
  fields: StageFieldConfig[]
  docTypes: string[]
}

export const STAGES: WorkflowStage[] = [
  { key: 'rfq', name: 'RFQ receipt', seq: 0, slaDays: 2, group: 'Commercial', role: 'Sales Manager', actions: ['Submit', 'Approve', 'Cancel'] },
  { key: 'feasibility', name: 'Concept & feasibility', seq: 1, slaDays: 2, group: 'Commercial', role: 'Applications Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'quotation', name: 'Quotation preparation', seq: 2, slaDays: 2, group: 'Commercial', role: 'Sales Manager', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'purchaseConfirmation', name: 'Purchase confirmation', seq: 3, slaDays: 1, group: 'Commercial', role: 'Sales Manager', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'design', name: 'Final design', seq: 4, slaDays: 4, group: 'Engineering', role: 'Design Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'drawing', name: 'Drawing release & approval', seq: 5, slaDays: 2, group: 'Engineering', role: 'Design Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  {
    key: 'mfgplan', name: 'Manufacturing planning', seq: 6, slaDays: 2, group: 'Planning', role: 'Planning Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'],
    subSteps: ['7.1 Process & fixture plan', '7.2 Tooling & CAM program', '7.3 Material & stock plan', '7.4 Work order release'],
  },
  { key: 'machining', name: 'Production / machining', seq: 7, slaDays: 5, group: 'Manufacturing', role: 'Production Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Hold', 'Cancel'] },
  { key: 'quality', name: 'In-process quality', seq: 8, slaDays: 2, group: 'Manufacturing', role: 'QC Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'coating', name: 'Surface coating', seq: 9, slaDays: 2, group: 'Finishing', role: 'Coating Supervisor', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'assembly', name: 'Assembly', seq: 10, slaDays: 4, group: 'Finishing', role: 'Assembly Lead', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'finalqc', name: 'Final quality', seq: 11, slaDays: 2, group: 'Finishing', role: 'QC Engineer', actions: ['Submit', 'Approve', 'Rework', 'Return', 'Cancel'] },
  { key: 'dispatch', name: 'Dispatch', seq: 12, slaDays: 1, group: 'Dispatch', role: 'Logistics Coordinator', actions: ['Submit', 'Approve', 'Cancel'] },
]

export const KIND_STAGES: Record<Kind, number[]> = {
  rfq: [0],
  feasibility: [1],
  quotation: [2],
  purchaseConfirmation: [3],
  job: [4, 5, 6, 7, 8, 9, 10, 11, 12],
}

export const KIND_LABEL: Record<Kind, string> = { rfq: 'RFQ', feasibility: 'Feasibility', quotation: 'Quotation', purchaseConfirmation: 'Purchase confirmation', job: 'Job order' }

export const USERS = [
  { id: 'u1', name: 'Rohan Kumar', role: 'Sales Manager', initials: 'RK' },
  { id: 'u2', name: 'Priya Sharma', role: 'Applications Engineer', initials: 'PS' },
  { id: 'u3', name: 'Neha Verma', role: 'Applications Engineer', initials: 'NV' },
  { id: 'u4', name: 'Arjun Mehta', role: 'Design Engineer', initials: 'AM' },
  { id: 'u5', name: 'Sneha Iyer', role: 'Design Engineer', initials: 'SI' },
  { id: 'u6', name: 'Kavya Nair', role: 'Design Engineer', initials: 'KN' },
  { id: 'u7', name: 'Vikram Rao', role: 'Planning Engineer', initials: 'VR' },
  { id: 'u8', name: 'Sanjay Menon', role: 'Planning Engineer', initials: 'SM' },
  { id: 'u9', name: 'Pooja Gupta', role: 'Planning Engineer', initials: 'PG' },
  { id: 'u10', name: 'Meera Nair', role: 'QC Engineer', initials: 'MN' },
  { id: 'u11', name: 'Aditya Singh', role: 'QC Engineer', initials: 'AS' },
  { id: 'u12', name: 'Divya Pillai', role: 'QC Engineer', initials: 'DP' },
  { id: 'u13', name: 'Kiran Patel', role: 'Store In-charge', initials: 'KP' },
  { id: 'u14', name: 'Rahul Verma', role: 'Store In-charge', initials: 'RV' },
  { id: 'u15', name: 'Isha Banerjee', role: 'Store In-charge', initials: 'IB' },
  { id: 'u16', name: 'Varun Shetty', role: 'Production Engineer', initials: 'VS' },
  { id: 'u17', name: 'Amit Saxena', role: 'Machinist', initials: 'AS' },
  { id: 'u18', name: 'Nikhil Joshi', role: 'Coating Supervisor', initials: 'NJ' },
  { id: 'u19', name: 'Farhan Ali', role: 'Assembly Lead', initials: 'FA' },
  { id: 'u20', name: 'Ananya Desai', role: 'Logistics Coordinator', initials: 'AD' },
]

export const PERSONNEL_OPTIONS = USERS.map(u => u.name)
export const ENGINEER_OPTIONS = USERS.filter(u => u.role.includes('Engineer') || u.role.includes('Machinist') || u.role.includes('Supervisor') || u.role.includes('Lead')).map(u => u.name)

export const STAGE_CONFIG: Record<string, StagePageConfig> = {
  rfq: {
    key: 'rfq', title: 'RFQ', blurb: 'Customer enquiry desk — capture requirements, attachments and target dates.',
    fields: [
      { key: 'drawingNumber', label: 'Drawing number', type: 'text', placeholder: 'e.g. DWG-2041-RevA' },
      { key: 'targetDate', label: 'Target date', type: 'date' },
      { key: 'partName', label: 'Part name', type: 'text', placeholder: 'Part as per enquiry' },
    ],
    docTypes: ['Enquiry drawings', 'RFQ attachments'],
  },
  feasibility: {
    key: 'feasibility', title: 'Feasibility', blurb: 'Engineering feasibility — availability, complexity, risk and estimated cost.',
    fields: [
      { key: 'assignedEngineer', label: 'Assigned engineer', type: 'select', options: ENGINEER_OPTIONS },
      { key: 'machineAvailability', label: 'Machine availability', type: 'select', options: ['Available', 'Partial', 'Unavailable'] },
      { key: 'materialAvailability', label: 'Material availability', type: 'select', options: ['Available', 'Partial', 'Procure'] },
      { key: 'complexity', label: 'Complexity', type: 'select', options: ['Low', 'Medium', 'High'] },
      { key: 'risk', label: 'Risk', type: 'select', options: ['Low', 'Medium', 'High'] },
      { key: 'estimatedCost', label: 'Estimated cost (₹)', type: 'number' },
      { key: 'decision', label: 'Decision', type: 'select', options: ['Proceed', 'Proceed with conditions', 'Withdraw'] },
    ],
    docTypes: ['Feasibility report', 'Material cert'],
  },
  quotation: {
    key: 'quotation', title: 'Quotation', blurb: 'Commercial offer — items, price, lead time, terms and validity.',
    fields: [
      { key: 'quotationNumber', label: 'Quotation number', type: 'text', placeholder: 'e.g. Q-2026-1042' },
      { key: 'items', label: 'Items', type: 'textarea', placeholder: 'Line items covered by this offer' },
      { key: 'price', label: 'Price (₹)', type: 'number' },
      { key: 'leadTime', label: 'Lead time (days)', type: 'number' },
      { key: 'terms', label: 'Terms', type: 'text', placeholder: 'e.g. 50% advance, 50% on delivery' },
      { key: 'validity', label: 'Validity (days)', type: 'number' },
    ],
    docTypes: ['Quotation PDF', 'Price break-up'],
  },
  purchaseConfirmation: {
    key: 'purchaseConfirmation', title: 'Purchase Confirmation', blurb: 'Customer PO receipt — approve to generate the Job Order.',
    fields: [
      { key: 'poNumber', label: 'PO number', type: 'text', placeholder: 'e.g. PO-88231' },
      { key: 'poDate', label: 'PO date', type: 'date' },
      { key: 'amount', label: 'Amount (₹)', type: 'number' },
      { key: 'deliveryDate', label: 'Delivery date', type: 'date' },
    ],
    docTypes: ['PO confirmation', 'Payment terms'],
  },
  design: {
    key: 'design', title: 'Final Design', blurb: 'Engineering design — designer, revision, material and tolerance.',
    fields: [
      { key: 'assignedDesigner', label: 'Assigned designer', type: 'select', options: ENGINEER_OPTIONS },
      { key: 'revision', label: 'Revision', type: 'select', options: ['A', 'B', 'C', 'D'] },
      { key: 'material', label: 'Material', type: 'select', options: ['Al 6061-T6', 'SS 304', 'SS 316L', 'EN8', 'S45C', 'Titanium Gr5', 'Brass C3604', 'EN24', 'Al 7075-T6'] },
      { key: 'tolerance', label: 'Tolerance', type: 'text', placeholder: 'e.g. ±0.02 mm' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Design notes, special callouts' },
    ],
    docTypes: ['3D model', 'Drawing files', 'DFM review'],
  },
  drawing: {
    key: 'drawing', title: 'Drawing Approval', blurb: 'Drawing review — reviewer release before manufacturing planning.',
    fields: [
      { key: 'reviewer', label: 'Reviewer', type: 'select', options: ENGINEER_OPTIONS },
      { key: 'revision', label: 'Revision', type: 'select', options: ['A', 'B', 'C', 'D'] },
      { key: 'comments', label: 'Review comments', type: 'textarea', placeholder: 'GD&T review, notes, callouts' },
    ],
    docTypes: ['Drawing PDF', 'GD&T review'],
  },
  mfgplan: {
    key: 'mfgplan', title: 'Manufacturing Planning', blurb: 'Process planning — 10-step readiness before production starts.',
    fields: [
      { key: 'processEngineer', label: 'Process engineer', type: 'select', options: ENGINEER_OPTIONS },
      { key: 'storeAvailability', label: 'Store availability', type: 'select', options: ['Available', 'Partial', 'Procure'] },
      { key: 'cylinderRequest', label: 'Cylinder request', type: 'text', placeholder: 'e.g. Ø125 × 300 mm, qty 12' },
      { key: 'cylinderOrder', label: 'Cylinder order', type: 'text', placeholder: 'e.g. PO-77812' },
      { key: 'binAllocation', label: 'BIN allocation', type: 'text', placeholder: 'e.g. BIN-7A-102' },
      { key: 'sourcing', label: 'In-house / Outsource', type: 'select', options: ['In-house', 'Outsource', 'Vendor assisted'] },
      { key: 'machiningPlan', label: 'Machining plan', type: 'textarea', placeholder: 'OP10 turn → OP20 mill → OP30 grind' },
      { key: 'bom', label: 'BOM', type: 'textarea', placeholder: 'Materials, bought-outs, consumables' },
      { key: 'cylinderList', label: 'Cylinder list', type: 'textarea', placeholder: 'Cylinder IDs with sizes' },
      { key: 'processSequence', label: 'Process sequence', type: 'textarea', placeholder: 'Numbered operation sequence' },
    ],
    docTypes: ['BOM', 'Cylinder list', 'Process sheet', 'Store request'],
  },
  machining: {
    key: 'machining', title: 'Machining', blurb: 'Production floor — operations across three machines execute independently.',
    fields: [],
    docTypes: ['CAM program', 'Setup sheet'],
  },
  quality: {
    key: 'quality', title: 'Quality Checking', blurb: 'Inspection results and measurements — reject returns to machining.',
    fields: [
      { key: 'inspectionResult', label: 'Inspection result', type: 'select', options: ['Pass', 'Fail', 'Pending'] },
      { key: 'measurements', label: 'Measurements', type: 'textarea', placeholder: 'Critical dimensions and results' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Inspection remarks' },
    ],
    docTypes: ['Inspection report', 'First article report'],
  },
  coating: {
    key: 'coating', title: 'Surface Coating', blurb: 'Coating type, thickness and inspection before assembly.',
    fields: [
      { key: 'coatingType', label: 'Coating type', type: 'select', options: ['Anodizing Type II', 'Anodizing Type III', 'Powder coating', 'Zinc plating', 'Paint'] },
      { key: 'thickness', label: 'Thickness (µm)', type: 'number' },
      { key: 'inspection', label: 'Inspection', type: 'select', options: ['Pending', 'Pass', 'Fail'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Coating remarks' },
    ],
    docTypes: ['Coating spec'],
  },
  assembly: {
    key: 'assembly', title: 'Assembly', blurb: 'Assembly resources, workers, components and time.',
    fields: [
      { key: 'resources', label: 'Resources', type: 'text', placeholder: 'e.g. VMC 3-axis, press' },
      { key: 'workers', label: 'Workers', type: 'number' },
      { key: 'components', label: 'Components', type: 'text', placeholder: 'e.g. Housing, cover, fasteners' },
      { key: 'timeHours', label: 'Time (hrs)', type: 'number' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' },
    ],
    docTypes: ['Assembly instruction'],
  },
  finalqc: {
    key: 'finalqc', title: 'Final Quality', blurb: 'Final inspection — approve to release for dispatch.',
    fields: [
      { key: 'finalInspection', label: 'Final inspection', type: 'select', options: ['Pass', 'Fail'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Final QC remarks' },
    ],
    docTypes: ['Final QC report', 'Certificate of conformity'],
  },
  dispatch: {
    key: 'dispatch', title: 'Dispatch', blurb: 'Packing, courier and dispatch — completes the Job Order.',
    fields: [
      { key: 'packing', label: 'Packing', type: 'select', options: ['Crate + anti-rust wrap', 'Palletized', 'Export crate', 'Standard cartons'] },
      { key: 'courier', label: 'Courier', type: 'select', options: ['Own fleet', 'Blue Dart', 'DTDC Express', 'Delhivery'] },
      { key: 'vehicle', label: 'Vehicle', type: 'text', placeholder: 'e.g. LCV 1T — TN-01-2345' },
      { key: 'invoiceNumber', label: 'Invoice number', type: 'text', placeholder: 'e.g. INV-2026-1180' },
      { key: 'dispatchDate', label: 'Dispatch date', type: 'date' },
      { key: 'tracking', label: 'Tracking', type: 'text', placeholder: 'e.g. TRK-8841-A2' },
    ],
    docTypes: ['Dispatch note', 'Packing list'],
  },
}

const PREFIXES = ['Aero', 'Vega', 'Nova', 'Summit', 'Vertex', 'Meridian', 'Crest', 'Orion', 'Zenith', 'Polaris', 'Atlas', 'Helix', 'Quantum', 'Triton', 'Nexus', 'Stellar', 'Proton', 'Dynamo', 'Vector', 'Titan', 'Fusion', 'Apex', 'Core', 'Pioneer', 'Orbit', 'Sapphire', 'Cobalt', 'Turbo', 'Aurora', 'Beacon', 'Eclipse', 'Falcon', 'Glacier', 'Harbor', 'Jupiter', 'Kinetic', 'Lumen', 'Matrix', 'Neon', 'Opus', 'Prism', 'Quartz', 'Rhythm', 'Solar', 'Thunder', 'Unity', 'Willow', 'Xenon', 'Yonder', 'Zephyr']
const SUFFIXES = ['Engineering', 'Aerospace', 'Precision', 'Industries', 'Works', 'Manufacturing', 'Components', 'Systems', 'Automation', 'Fabrication']
const CONTACTS = ['Rohit Sharma', 'Priya Nair', 'Arjun Mehta', 'Sneha Iyer', 'Vikram Rao', 'Meera Kulkarni', 'Kiran Patel', 'Ananya Desai', 'Aditya Singh', 'Farhan Ali', 'Rahul Verma', 'Pooja Gupta', 'Sanjay Menon', 'Divya Pillai', 'Nikhil Joshi', 'Kavya Reddy', 'Amit Saxena', 'Isha Banerjee', 'Varun Shetty', 'Neha Kapoor']
const PROJECTS = ['Precision Actuator Housing', 'Turbine Bearing Retainer', 'Vacuum Chamber Flange', 'Sensor Mounting Bracket', 'Hydraulic Valve Body', 'Motor End Cap', 'Gear Housing', 'Fixture Base Plate', 'Nozzle Insert', 'Impeller Shaft', 'Connector Body', 'Heat Exchanger Manifold', 'Bearing Sleeve', 'Coupling Adapter', 'Guide Rail Block', 'Rotor Disc', 'Dowel Pin Set', 'Housing Cover Plate', 'Throttle Body', 'Pump Impeller']
export const MATERIALS = ['Al 6061-T6', 'SS 304', 'SS 316L', 'EN8', 'S45C', 'Titanium Gr5', 'Brass C3604', 'EN24', 'Al 7075-T6']
const NOTES = ['Customer requires full documentation pack with CoC.', 'Rush order — lead time is critical for this line.', 'Material to be sourced with mill test certificate.', 'Finish per drawing note 3.2, no exceptions.', 'Repeat order, tooling already available in house.', 'First article inspection required before batch run.', 'Packing for export — anti-rust wrap and crate.', 'Supplier parts to be inspected on arrival.']
const OP_POOL = [
  { op: 'Rough turning', machine: 'Machining 1' },
  { op: 'Finish turning', machine: 'Machining 1' },
  { op: 'Milling — keyway', machine: 'Machining 2' },
  { op: 'Drilling & tapping', machine: 'Machining 2' },
  { op: 'Grinding OD', machine: 'Machining 3' },
  { op: 'Deburr & inspect', machine: 'Machining 3' },
]

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86400000
const now = Date.now()
const iso = (ms: number) => new Date(ms).toISOString()

export const CUSTOMERS = [
  { id: 'C1', name: 'Aero Aerospace' },
  { id: 'C2', name: 'Vega Precision' },
  { id: 'C3', name: 'Nova Industries' },
  { id: 'C4', name: 'Summit Works' },
  { id: 'C5', name: 'Meridian Components' },
]

const DOC_POOL: Record<string, string[]> = {
  rfq: ['RFQ request.pdf', 'Enquiry drawings.zip'],
  feasibility: ['Feasibility report.pdf', 'Material cert.pdf'],
  quotation: ['Quotation Q-2026.pdf', 'Price break-up.xlsx'],
  purchaseConfirmation: ['PO confirmation.pdf', 'Payment terms.pdf'],
  design: ['3D model.step', 'DFM review.pdf'],
  drawing: ['Drawing DWG-2026.pdf', 'GD&T review.xlsx'],
  mfgplan: ['Process plan.xlsx', 'Tooling list.xlsx', 'CAM program.nc'],
  machining: ['CAM program.nc', 'Setup sheet.pdf'],
  quality: ['Inspection report.pdf', 'First article report.pdf'],
  coating: ['Coating spec.pdf'],
  assembly: ['Assembly instruction.pdf'],
  finalqc: ['Final QC report.pdf', 'Certificate of conformity.pdf'],
  dispatch: ['Dispatch note.pdf', 'Packing list.pdf'],
}

const pick = <T,>(rand: () => number, arr: T[]): T => arr[Math.floor(rand() * arr.length)]
const randInt = (rand: () => number, min: number, max: number) => min + Math.floor(rand() * (max - min + 1))
const userForStage = (i: number) => USERS.find(u => u.role === STAGES[i].role)!

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10)

function stageDataFor(rand: () => number, stageIndex: number, value: number, qty: number): Record<string, string> {
  const cfg = STAGE_CONFIG[STAGES[stageIndex].key]
  if (!cfg) return {}
  const d: Record<string, string> = {}
  const one = (arr: string[]) => arr[Math.floor(rand() * arr.length)]
  cfg.fields.forEach(f => {
    switch (f.key) {
      case 'assignedEngineer': case 'assignedDesigner': case 'reviewer': case 'processEngineer':
        d[f.key] = one(ENGINEER_OPTIONS); break
      case 'estimatedCost': d[f.key] = String(Math.round(value * 0.72)); break
      case 'price': d[f.key] = String(Math.round(value * 0.9)); break
      case 'amount': d[f.key] = String(Math.round(value * 1.08)); break
      case 'thickness': d[f.key] = String(12 + Math.floor(rand() * 14)); break
      case 'workers': d[f.key] = String(2 + Math.floor(rand() * 5)); break
      case 'timeHours': d[f.key] = String(8 + Math.floor(rand() * 33)); break
      case 'leadTime': d[f.key] = String(15 + Math.floor(rand() * 31)); break
      case 'validity': d[f.key] = '30'; break
      case 'targetDate': case 'deliveryDate': d[f.key] = isoDate(Date.now() + randInt(rand, 15, 75) * DAY); break
      case 'poDate': d[f.key] = isoDate(Date.now() - randInt(rand, 1, 20) * DAY); break
      case 'dispatchDate': d[f.key] = isoDate(Date.now() + randInt(rand, 0, 5) * DAY); break
      case 'drawingNumber': d[f.key] = `DWG-${2040 + Math.floor(rand() * 12)}-${randInt(rand, 100, 999)}-${one(['A', 'B', 'C'])}`; break
      case 'partName': d[f.key] = one(PROJECTS); break
      case 'quotationNumber': d[f.key] = `Q-2026-${1000 + randInt(rand, 1, 400)}`; break
      case 'poNumber': case 'cylinderOrder': d[f.key] = `PO-${randInt(rand, 20000, 99999)}`; break
      case 'invoiceNumber': d[f.key] = `INV-2026-${1000 + randInt(rand, 1, 900)}`; break
      case 'tracking': d[f.key] = `TRK-${randInt(rand, 1000, 9999)}-${one(['A', 'B', 'C', 'D'])}`; break
      case 'vehicle': d[f.key] = one(['LCV 1T — TN-01-2345', 'Truck 7T — TN-10-8890', 'Van — TN-22-4401']); break
      case 'cylinderRequest': d[f.key] = `Ø${100 + Math.floor(rand() * 7) * 25} × ${200 + Math.floor(rand() * 4) * 100} mm, qty ${Math.max(2, Math.round(qty / 10))}`; break
      case 'binAllocation': d[f.key] = `BIN-${one(['A', 'B', 'C'])}-${randInt(rand, 100, 999)}`; break
      case 'machiningPlan': d[f.key] = 'OP10 Rough turn → OP20 Finish turn → OP30 Mill keyway → OP40 Drill & tap → OP50 Grind OD → OP60 Deburr & inspect'; break
      case 'bom': d[f.key] = 'Bar stock EN8 Ø130×400 — 2 pcs; carbide inserts — 3 pcs; tapping fluid; packing consumables'; break
      case 'cylinderList': d[f.key] = 'CYL-01 Ø125×300 — 2 pcs; CYL-02 Ø100×250 — 2 pcs'; break
      case 'processSequence': d[f.key] = '1. Material receiving & inspection\n2. OP10–OP60 per machining plan\n3. In-process quality\n4. Surface coating\n5. Assembly\n6. Final QC & packing'; break
      case 'items': d[f.key] = one(['Machined housing & cover as per DWG', 'Complete assembly kit', 'Shaft & retainer set']); break
      case 'terms': d[f.key] = one(['50% advance, 50% on delivery', 'Net 30 days', 'Net 45 days']); break
      case 'tolerance': d[f.key] = one(['±0.02 mm', '±0.05 mm', '±0.01 mm', '±0.10 mm']); break
      case 'notes': case 'remarks': d[f.key] = one(NOTES); break
      case 'measurements': d[f.key] = `Ø${(50 + rand() * 8).toFixed(2)} / ${(50 + rand() * 8).toFixed(2)} mm — within tolerance; flatness 0.02 mm verified`; break
      case 'resources': d[f.key] = one(['VMC 3-axis + bench press', 'CNC lathe + torque tools', 'Hydraulic press + fixture bench']); break
      case 'components': d[f.key] = one(['Housing, cover, fasteners, seal kit', 'Shaft, retainer, keys, O-rings']); break
      case 'inspectionResult': d[f.key] = rand() < 0.8 ? 'Pass' : rand() < 0.5 ? 'Fail' : 'Pending'; break
      case 'inspection': d[f.key] = rand() < 0.7 ? 'Pass' : 'Pending'; break
      case 'finalInspection': d[f.key] = 'Pass'; break
      case 'comments': d[f.key] = one(['GD&T callouts verified — minor update to note 3.2', 'Section views OK, tolerance block updated', 'Tolerance band confirmed with customer']); break
      default:
        if (f.options?.length) d[f.key] = one(f.options)
        else if (f.type === 'number') d[f.key] = String(randInt(rand, 1, 999))
        else d[f.key] = ''
    }
  })
  return d
}

function opsFor(rand: () => number, stageIndex: number, atMs: number, active: boolean): MachiningOp[] {
  if (stageIndex < 7) return []
  const count = 2 + Math.floor(rand() * 3)
  const ops: MachiningOp[] = []
  for (let i = 0; i < count; i++) {
    const tpl = OP_POOL[i % OP_POOL.length]
    const done = stageIndex > 7 || (active && rand() < 0.4)
    const running = active && !done && i === 0
    ops.push({
      id: `op${i + 1}`, op: tpl.op, machine: tpl.machine,
      operator: USERS.find(u => u.role === 'Machinist')!.name,
      start: done || running ? iso(atMs + i * 0.6 * DAY) : undefined,
      end: done ? iso(atMs + (i + 1) * 0.8 * DAY) : undefined,
      status: done ? 'Done' : running ? 'In Progress' : 'Queued',
    })
  }
  return ops
}

const ISSUE_POOL: [string, IssueSeverity][] = [
  ['Material cert awaited from mill', 'Medium'],
  ['Fixture wear on Machining 1', 'High'],
  ['Roughness above spec on final OD', 'High'],
  ['Drawing revision mismatch with PO', 'Critical'],
  ['Coating thickness variance on batch', 'Medium'],
  ['Customer requested delivery date pull-in', 'Low'],
  ['First article pending customer approval', 'Medium'],
]
const REVIEW_POOL: [string, string][] = [
  ['Feasibility review', 'Proceed — machine capacity available.'],
  ['DFM check', 'Add break edge note 3.2 to drawing.'],
  ['Quotation pricing review', 'Price aligned with cost estimate.'],
  ['GD&T review', 'Tolerance stack acceptable.'],
  ['Process capability review', 'Tooling plan approved for batch.'],
  ['Final QC review', 'Dimensions within tolerance on all samples.'],
]
function issuesFor(rand: () => number, id: string, stageIndex: number, atMs: number, by: string): Issue[] {
  const n = rand() < 0.65 ? 1 : rand() < 0.8 ? 2 : 0
  const out: Issue[] = []
  const pool = [...ISSUE_POOL]
  for (let i = 0; i < n; i++) {
    const [title, severity] = pool.splice(Math.floor(rand() * pool.length), 1)[0]
    const open = i === 0 && rand() < 0.7
    out.push({ id: `${id}-i${i + 1}`, title, severity, description: `${title} — logged by ${by} at ${STAGES[stageIndex].name}.`, assignedTo: by, status: open ? 'Open' : rand() < 0.5 ? 'Resolved' : 'Closed', at: iso(atMs - i * DAY), by })
  }
  return out
}
function reviewsFor(rand: () => number, id: string, stageIndex: number, atMs: number, by: string): Review[] {
  if (rand() < 0.5) return []
  const [topic, comment] = REVIEW_POOL[Math.floor(rand() * REVIEW_POOL.length)]
  return [{ id: `${id}-r1`, topic, reviewer: by, comment, decision: rand() < 0.6 ? 'Approved' : rand() < 0.8 ? 'Need Changes' : 'Rejected', at: iso(atMs - DAY) }]
}
const COMMENT_POOL = ['Material received and dimension-checked.', 'Customer confirmed the revised delivery date.', 'First article sent for approval.', 'Tooling ready — kick off machining.', 'Coating spec confirmed with vendor.', 'Packing list verified against order.']
function commentsFor(rand: () => number, id: string, atMs: number, by: string): Comment[] {
  if (rand() < 0.4) return []
  const n = 1 + Math.floor(rand() * 2)
  const out: Comment[] = []
  const pool = [...COMMENT_POOL]
  for (let i = 0; i < n; i++) {
    const text = pool.splice(Math.floor(rand() * pool.length), 1)[0]
    out.push({ id: `${id}-c${i + 1}`, at: iso(atMs - i * 0.5 * DAY), by, text })
  }
  return out
}

function makeRecord(rand: () => number, id: string, kind: Kind, parentId: string | undefined, customer: string, contact: string, project: string, priority: Priority, value: number, qty: number, material: string, stageIndex: number, status: Status, startedMs: number, note: string, iteration = 1): WorkItem {
  const stage = STAGES[stageIndex]
  const user = userForStage(stageIndex)
  const stageEnteredMs = Math.min(now - randInt(rand, 0, Math.max(1, stage.slaDays)) * DAY, startedMs + 60 * DAY)
  const reached = KIND_STAGES[kind].filter(si => si <= stageIndex)

  const documents: Doc[] = []
  const curPool = DOC_POOL[STAGES[stageIndex].key] || []
  const nCur = Math.min(curPool.length, 2 + (rand() < 0.5 ? 1 : 0))
  for (let idx = 0; idx < nCur; idx++) {
    documents.push({ id: `${id}-d${idx}`, name: curPool[idx], size: `${(0.3 + rand() * 4).toFixed(1)} MB`, at: iso(stageEnteredMs - idx * 0.4 * DAY), by: user.name, version: 1 + (idx === 0 && rand() < 0.35 ? 1 : 0) })
  }
  if (documents.length < 3 && reached.length > 1 && rand() < 0.6) {
    const prev = reached[reached.length - 2]
    const pool = DOC_POOL[STAGES[prev].key] || []
    if (pool.length) documents.push({ id: `${id}-d${documents.length}`, name: pool[0], size: `${(0.3 + rand() * 4).toFixed(1)} MB`, at: iso(stageEnteredMs - 6 * DAY), by: userForStage(prev).name, version: 1 })
  }

  const audit: AuditEntry[] = []
  if (parentId) audit.push({ id: `${id}-a${audit.length}`, at: iso(startedMs), stage: stage.name, action: `Created from ${parentId}`, by: user.name, iteration })
  const pos = KIND_STAGES[kind].indexOf(stageIndex)
  for (let p = 0; p < pos; p++) {
    const s = STAGES[KIND_STAGES[kind][p]]
    const u = userForStage(KIND_STAGES[kind][p])
    audit.push({ id: `${id}-a${audit.length}`, at: iso(startedMs + (stageEnteredMs - startedMs) * ((p + 1) / pos)), stage: s.name, action: 'Approved', by: u.name, iteration: 1 })
  }
  if (status !== 'Draft' && (pos === KIND_STAGES[kind].length - 1 ? status !== 'Approved' : true)) {
    const action = status === 'Completed' ? 'Completed' : status === 'Cancelled' ? 'Cancelled' : status === 'Rejected' ? 'Rejected' : status === 'On Hold' ? 'Hold' : status === 'Returned' ? 'Return' : status === 'Rework' ? 'Rejected — returned to previous stage' : status === 'Approved' ? 'Approved' : status === 'Waiting Approval' ? 'Submitted' : 'In progress'
    audit.push({ id: `${id}-a${audit.length}`, at: iso(stageEnteredMs), stage: stage.name, action, by: user.name, note: status === 'Returned' || status === 'Rework' ? 'Rework required before continuation' : undefined, iteration })
  }
  if (audit.length === 0) audit.push({ id: `${id}-a0`, at: iso(startedMs), stage: STAGES[KIND_STAGES[kind][0]].name, action: 'Draft', by: userForStage(KIND_STAGES[kind][0]).name, iteration: 1 })

  const data: Record<string, string> = {}
  reached.forEach(si => Object.assign(data, stageDataFor(rand, si, value, qty)))

  return {
    id, kind, parentId, customer, contact, project, priority, value, qty, material,
    stageIndex, status, iteration, owner: user.name, initials: user.initials,
    startedAt: iso(startedMs), stageEnteredAt: iso(stageEnteredMs), slaDue: iso(stageEnteredMs + stage.slaDays * DAY),
    completedAt: status === 'Completed' ? iso(stageEnteredMs + Math.max(1, Math.round(stage.slaDays * 0.9)) * DAY) : undefined,
    documents, audit, note,
    data, operations: opsFor(rand, stageIndex, stageEnteredMs, status !== 'Completed' && status !== 'Cancelled' && status !== 'Rejected'),
    issues: issuesFor(rand, id, stageIndex, stageEnteredMs, user.name),
    reviews: reviewsFor(rand, id, stageIndex, stageEnteredMs, user.name),
    comments: commentsFor(rand, id, stageEnteredMs, user.name),
  }
}

const rand = mulberry32(20260801)
let count = 0
const idFor = (kind: Kind) => {
  count += 1
  const prefix: Record<Kind, string> = { rfq: 'RFQ', feasibility: 'FEA', quotation: 'Q', purchaseConfirmation: 'PC', job: 'JOB' }
  return `${prefix[kind]}-2026-${String(1000 + count).slice(-4)}`
}

// Hand-curated seed — one active record per SOP stage (0-12) plus 2 completed
// jobs, so the entire RFQ → Dispatch pipeline is visible without data overload.
// Records form a chain via parentId: rfq → feasibility → quotation → PC → job.
export const mockItems: WorkItem[] = []
const C = (n: string) => CUSTOMERS.find(c => c.name === n)!.name
const R = (kind: Kind, customer: string, project: string, stageIndex: number, status: Status, startedDays: number, priority: Priority, value: number, qty: number, material: string, iteration = 1) =>
  makeRecord(rand, idFor(kind), kind, undefined, customer, C(customer), project, priority, value, qty, material, stageIndex, status, now - startedDays * DAY, pick(rand, NOTES), iteration)

mockItems.push(R('rfq', 'Aero Aerospace', 'Precision Actuator Housing', 0, 'Draft', 2, 'High', 420000, 250, 'Al 6061-T6'))
const feas = R('feasibility', 'Vega Precision', 'Turbine Bearing Retainer', 1, 'In Progress', 5, 'Medium', 380000, 120, 'EN8')
feas.parentId = mockItems[0].id
mockItems.push(feas)
const quot = R('quotation', 'Nova Industries', 'Vacuum Chamber Flange', 2, 'Rework', 9, 'High', 275000, 60, 'SS 316L', 2)
quot.parentId = feas.id
mockItems.push(quot)
const pc = R('purchaseConfirmation', 'Summit Works', 'Sensor Mounting Bracket', 3, 'Waiting Approval', 13, 'Medium', 185000, 400, 'Al 6061-T6')
pc.parentId = quot.id
mockItems.push(pc)
const jobSeeds: [string, string, number, Status, number, Priority, number, number, string][] = [
  ['Meridian Components', 'Hydraulic Valve Body', 4, 'In Progress', 17, 'High', 520000, 80, 'SS 304'],
  ['Aero Aerospace', 'Motor End Cap', 5, 'Waiting Approval', 21, 'Medium', 240000, 300, 'EN8'],
  ['Vega Precision', 'Gear Housing', 6, 'In Progress', 25, 'Medium', 460000, 50, 'EN24'],
  ['Nova Industries', 'Fixture Base Plate', 7, 'In Progress', 29, 'High', 150000, 15, 'Al 7075-T6'],
  ['Summit Works', 'Nozzle Insert', 8, 'Waiting Approval', 33, 'Medium', 98000, 500, 'Brass C3604'],
  ['Meridian Components', 'Impeller Shaft', 9, 'In Progress', 37, 'High', 310000, 40, 'S45C'],
  ['Aero Aerospace', 'Connector Body', 10, 'In Progress', 41, 'Medium', 130000, 260, 'Al 6061-T6'],
  ['Vega Precision', 'Bearing Sleeve', 11, 'Waiting Approval', 45, 'Low', 88000, 600, 'SS 304'],
  ['Nova Industries', 'Coupling Adapter', 12, 'In Progress', 49, 'Medium', 205000, 90, 'EN8'],
  ['Summit Works', 'Guide Rail Block', 12, 'Completed', 58, 'Medium', 175000, 45, 'S45C'],
  ['Meridian Components', 'Rotor Disc', 12, 'Completed', 75, 'Low', 420000, 25, 'Titanium Gr5'],
]
jobSeeds.forEach(([customer, project, stageIndex, status, startedDays, priority, value, qty, material]) => {
  const job = R('job', customer, project, stageIndex, status, startedDays, priority, value, qty, material)
  job.parentId = pc.id
  mockItems.push(job)
})
const overdueJob = mockItems.find(i => i.project === 'Impeller Shaft')!
overdueJob.slaDue = iso(now - 2 * DAY)

export const mockRfqData = mockItems.filter(i => i.kind === 'rfq')
export const mockJobs = mockItems.filter(i => i.kind === 'job')
export const mockEngineers = USERS.filter(u => u.role.includes('Engineer')).map(u => ({ name: u.name, initials: u.initials }))
