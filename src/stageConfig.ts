import { CUSTOMERS, ENGINEER_OPTIONS, MATERIALS, type StageAction } from './data/mockData'

export type ModalKind = 'engine' | 'assign' | 'form' | 'issue' | 'review' | 'upload' | 'handoff' | 'generate' | 'notify' | 'confirm'

export interface CreateFieldConfig {
  key: string
  label: string
  type: 'text' | 'number' | 'textarea' | 'select' | 'date' | 'table'
  options?: string[]
  required?: boolean
  placeholder?: string
  section: 'general' | 'stage'
  columns?: { key: string; label: string }[]
}

export interface CreateFormConfig {
  key: string
  title: string
  blurb: string
  fields: CreateFieldConfig[]
  docTypes: string[]
}

const MATERIAL_OPTIONS = MATERIALS
const ENGINEER_OPTIONS_LIST = ENGINEER_OPTIONS
const CUSTOMER_NAMES = CUSTOMERS.map(c => c.name)
const COATING_TYPES = ['Anodizing Type II', 'Anodizing Type III', 'Powder coating', 'Zinc plating', 'Paint']
const MACHINES = ['Machining 1', 'Machining 2', 'Machining 3']
const CURRENCIES = ['INR', 'USD', 'EUR', 'AED']

export const CREATE_FORMS: Record<string, CreateFormConfig> = {
  rfq: {
    key: 'rfq', title: 'Create RFQ', blurb: 'Capture a new customer enquiry.', docTypes: ['Enquiry drawings', 'RFQ attachments'],
    fields: [
      { key: 'customer', label: 'Customer *', type: 'select', options: CUSTOMER_NAMES, required: true, section: 'general' },
      { key: 'rfqDate', label: 'RFQ Date', type: 'date', section: 'general' },
      { key: 'partName', label: 'Part Name *', type: 'text', required: true, placeholder: 'e.g. Precision Actuator Housing', section: 'general' },
      { key: 'partNumber', label: 'Part Number', type: 'text', placeholder: 'e.g. P-88231', section: 'general' },
      { key: 'drawingNumber', label: 'Drawing Number', type: 'text', placeholder: 'e.g. DWG-2041-552-A', section: 'general' },
      { key: 'material', label: 'Material', type: 'select', options: MATERIAL_OPTIONS, section: 'general' },
      { key: 'quantity', label: 'Quantity *', type: 'number', required: true, placeholder: 'e.g. 250', section: 'general' },
      { key: 'targetDate', label: 'Target Delivery Date', type: 'date', section: 'general' },
      { key: 'priority', label: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'], section: 'general' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Requirements, delivery dates, special instructions…', section: 'stage' },
    ],
  },
  feasibility: {
    key: 'feasibility', title: 'Create Feasibility', blurb: 'Engineering feasibility assessment.', docTypes: ['Feasibility report', 'Material cert'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'engineer', label: 'Engineer', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'machineAvailability', label: 'Machine Availability', type: 'select', options: ['Available', 'Partial', 'Unavailable'], section: 'general' },
      { key: 'materialAvailability', label: 'Material Availability', type: 'select', options: ['Available', 'Partial', 'Procure'], section: 'general' },
      { key: 'risk', label: 'Risk Level', type: 'select', options: ['Low', 'Medium', 'High'], section: 'stage' },
      { key: 'complexity', label: 'Complexity', type: 'select', options: ['Low', 'Medium', 'High'], section: 'stage' },
      { key: 'recommendation', label: 'Recommendation', type: 'select', options: ['Proceed', 'Proceed with conditions', 'Withdraw'], section: 'stage' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Feasibility notes, assumptions…', section: 'stage' },
    ],
  },
  quotation: {
    key: 'quotation', title: 'Create Quotation', blurb: 'Prepare a commercial offer.', docTypes: ['Quotation PDF', 'Price break-up'],
    fields: [
      { key: 'rfq', label: 'RFQ', type: 'text', placeholder: 'e.g. RFQ-2026-1200', section: 'general' },
      { key: 'customer', label: 'Customer *', type: 'select', options: CUSTOMER_NAMES, required: true, section: 'general' },
      { key: 'validUntil', label: 'Valid Until', type: 'date', section: 'general' },
      { key: 'leadTime', label: 'Lead Time (days)', type: 'number', placeholder: 'e.g. 21', section: 'general' },
      { key: 'currency', label: 'Currency', type: 'select', options: CURRENCIES, section: 'general' },
      { key: 'items', label: 'Quotation Items', type: 'table', required: true, section: 'stage', columns: [{ key: 'description', label: 'Description' }, { key: 'qty', label: 'Qty' }, { key: 'price', label: 'Unit price (₹)' }] },
      { key: 'terms', label: 'Terms', type: 'text', placeholder: 'e.g. 50% advance, 50% on delivery', section: 'stage' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Pricing notes, assumptions…', section: 'stage' },
    ],
  },
  purchaseConfirmation: {
    key: 'purchaseConfirmation', title: 'Create Purchase Confirmation', blurb: 'Record the customer purchase order.', docTypes: ['PO confirmation', 'Payment terms'],
    fields: [
      { key: 'customer', label: 'Customer *', type: 'select', options: CUSTOMER_NAMES, required: true, section: 'general' },
      { key: 'poNumber', label: 'PO Number *', type: 'text', required: true, placeholder: 'e.g. PO-88231', section: 'general' },
      { key: 'poDate', label: 'PO Date', type: 'date', section: 'general' },
      { key: 'deliveryDate', label: 'Delivery Date', type: 'date', section: 'general' },
      { key: 'amount', label: 'Amount (₹) *', type: 'number', required: true, placeholder: 'e.g. 450000', section: 'general' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Payment terms, notes…', section: 'stage' },
    ],
  },
  design: {
    key: 'design', title: 'Create Design', blurb: 'Create the final design package.', docTypes: ['3D model', 'Drawing files', 'DFM review'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'designer', label: 'Designer', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'drawingNumber', label: 'Drawing Number', type: 'text', placeholder: 'e.g. DWG-2041-552-A', section: 'general' },
      { key: 'revision', label: 'Revision', type: 'select', options: ['A', 'B', 'C', 'D'], section: 'general' },
      { key: 'material', label: 'Material', type: 'select', options: MATERIAL_OPTIONS, section: 'general' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Design notes, callouts…', section: 'stage' },
    ],
  },
  drawing: {
    key: 'drawing', title: 'Release Drawing', blurb: 'Release approved drawings to manufacturing.', docTypes: ['Drawing PDF', 'GD&T review'],
    fields: [
      { key: 'drawing', label: 'Drawing', type: 'text', placeholder: 'e.g. DWG-2041-552-A', section: 'general' },
      { key: 'revision', label: 'Revision', type: 'select', options: ['A', 'B', 'C', 'D'], section: 'general' },
      { key: 'reviewer', label: 'Reviewer', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'releaseDate', label: 'Release Date', type: 'date', section: 'general' },
      { key: 'releaseNotes', label: 'Release Notes', type: 'textarea', placeholder: 'Release comments…', section: 'stage' },
    ],
  },
  mfgplan: {
    key: 'mfgplan', title: 'Create Manufacturing Plan', blurb: 'Prepare production.', docTypes: ['BOM', 'Cylinder list', 'Process sheet', 'Store request'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'processEngineer', label: 'Process Engineer', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'manufacturingType', label: 'Manufacturing Type', type: 'select', options: ['In-house', 'Outsource', 'Vendor assisted'], section: 'general' },
      { key: 'storeAvailability', label: 'Store Availability', type: 'select', options: ['Available', 'Partial', 'Procure'], section: 'general' },
      { key: 'bomName', label: 'BOM Name', type: 'text', placeholder: 'e.g. Housing assembly BOM', section: 'stage' },
      { key: 'cylinderList', label: 'Cylinder List', type: 'textarea', placeholder: 'Cylinder IDs with sizes', section: 'stage' },
      { key: 'processNotes', label: 'Process Notes', type: 'textarea', placeholder: 'OP10 turn → OP20 mill → OP30 grind', section: 'stage' },
    ],
  },
  machining: {
    key: 'machining', title: 'Create Machining Operation', blurb: 'Create a machining operation.', docTypes: ['CAM program', 'Setup sheet'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'machine', label: 'Machine', type: 'select', options: MACHINES, section: 'general' },
      { key: 'operator', label: 'Operator', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'operation', label: 'Operation', type: 'text', placeholder: 'e.g. Rough turning', section: 'general' },
      { key: 'estimatedTime', label: 'Estimated Time (hrs)', type: 'number', placeholder: 'e.g. 4', section: 'general' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Setup, tooling notes…', section: 'stage' },
    ],
  },
  quality: {
    key: 'quality', title: 'Create Inspection', blurb: 'Create an inspection record.', docTypes: ['Inspection report', 'First article report'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'inspector', label: 'Inspector', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'inspectionType', label: 'Inspection Type', type: 'select', options: ['First article', 'In-process', 'Final'], section: 'general' },
      { key: 'measurements', label: 'Measurements', type: 'textarea', placeholder: 'Critical dimensions and results', section: 'stage' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Inspection remarks', section: 'stage' },
    ],
  },
  coating: {
    key: 'coating', title: 'Create Coating Record', blurb: 'Create a coating record.', docTypes: ['Coating spec'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'coatingType', label: 'Coating Type', type: 'select', options: COATING_TYPES, section: 'general' },
      { key: 'thickness', label: 'Thickness (µm)', type: 'number', placeholder: 'e.g. 25', section: 'general' },
      { key: 'operator', label: 'Operator', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Coating notes…', section: 'stage' },
    ],
  },
  assembly: {
    key: 'assembly', title: 'Create Assembly', blurb: 'Create an assembly record.', docTypes: ['Assembly instruction'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'assemblyTeam', label: 'Assembly Team', type: 'text', placeholder: 'e.g. Team A', section: 'general' },
      { key: 'components', label: 'Components', type: 'text', placeholder: 'e.g. Housing, cover, fasteners', section: 'general' },
      { key: 'supervisor', label: 'Supervisor', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Assembly notes…', section: 'stage' },
    ],
  },
  finalqc: {
    key: 'finalqc', title: 'Create Final Inspection', blurb: 'Create the final inspection record.', docTypes: ['Final QC report', 'Certificate of conformity'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'inspector', label: 'Inspector', type: 'select', options: ENGINEER_OPTIONS_LIST, section: 'general' },
      { key: 'checklist', label: 'Checklist', type: 'textarea', placeholder: 'Final QC checklist items', section: 'stage' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Final QC remarks', section: 'stage' },
    ],
  },
  dispatch: {
    key: 'dispatch', title: 'Create Dispatch', blurb: 'Prepare dispatch.', docTypes: ['Dispatch note', 'Packing list'],
    fields: [
      { key: 'jobOrder', label: 'Job Order', type: 'text', placeholder: 'e.g. JOB-2026-1005', section: 'general' },
      { key: 'customer', label: 'Customer *', type: 'select', options: CUSTOMER_NAMES, required: true, section: 'general' },
      { key: 'dispatchDate', label: 'Dispatch Date', type: 'date', section: 'general' },
      { key: 'vehicle', label: 'Vehicle', type: 'text', placeholder: 'e.g. LCV 1T — TN-01-2345', section: 'general' },
      { key: 'courier', label: 'Courier', type: 'select', options: ['Own fleet', 'Blue Dart', 'DTDC Express', 'Delhivery'], section: 'general' },
      { key: 'trackingNumber', label: 'Tracking Number', type: 'text', placeholder: 'e.g. TRK-8841-A2', section: 'general' },
      { key: 'invoiceNumber', label: 'Invoice Number', type: 'text', placeholder: 'e.g. INV-2026-1180', section: 'general' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Packing / dispatch notes…', section: 'stage' },
    ],
  },
}

export interface StageActionDef {
  key: string
  label: string
  kind: 'primary' | 'approve' | 'danger' | 'warn' | 'default' | 'ghost'
  modal: ModalKind
  engine?: StageAction
  doc?: string
  field?: string
  msg?: string
  handoff?: boolean
}

export const STAGE_ACTIONS: Record<string, StageActionDef[]> = {
  rfq: [
    { key: 'edit', label: 'Edit RFQ', kind: 'default', modal: 'form' },
    { key: 'submit', label: 'Submit RFQ', kind: 'approve', modal: 'engine', engine: 'Submit' },
    { key: 'approve', label: 'Approve RFQ', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject RFQ', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
    { key: 'upload', label: 'Upload Attachment', kind: 'ghost', modal: 'upload' },
  ],
  feasibility: [
    { key: 'feasibility', label: 'Update Feasibility', kind: 'default', modal: 'form' },
    { key: 'approve', label: 'Approve Feasibility', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'assign', label: 'Assign Engineer', kind: 'default', modal: 'assign' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
    { key: 'review', label: 'Add Review', kind: 'ghost', modal: 'review' },
    { key: 'createQuotation', label: 'Create Quotation', kind: 'approve', modal: 'handoff', handoff: true },
  ],
  quotation: [
    { key: 'edit', label: 'Edit Quote', kind: 'default', modal: 'form' },
    { key: 'pdf', label: 'Generate PDF', kind: 'default', modal: 'generate', doc: 'Quotation.pdf' },
    { key: 'approve', label: 'Approve', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'send', label: 'Send Customer', kind: 'default', modal: 'notify', msg: 'Quotation marked as sent to customer' },
    { key: 'revise', label: 'Revise', kind: 'warn', modal: 'engine', engine: 'Rework' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
    { key: 'createConfirmation', label: 'Create Purchase Confirmation', kind: 'approve', modal: 'handoff', handoff: true },
  ],
  purchaseConfirmation: [
    { key: 'accept', label: 'Accept PO', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'assign', label: 'Assign Project', kind: 'default', modal: 'assign' },
    { key: 'upload', label: 'Upload PO', kind: 'ghost', modal: 'upload' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
    { key: 'createJobOrder', label: 'Create Job Order', kind: 'approve', modal: 'handoff', handoff: true },
  ],
  design: [
    { key: 'upload', label: 'Upload Drawing', kind: 'default', modal: 'upload' },
    { key: 'replace', label: 'Replace Drawing', kind: 'default', modal: 'upload' },
    { key: 'approve', label: 'Approve Design', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'revision', label: 'Create Revision', kind: 'warn', modal: 'generate', doc: 'Drawing revision update.pdf' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
    { key: 'review', label: 'Add Review', kind: 'ghost', modal: 'review' },
  ],
  drawing: [
    { key: 'release', label: 'Release Drawing', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'cancel', label: 'Cancel Release', kind: 'warn', modal: 'engine', engine: 'Return' },
    { key: 'notify', label: 'Notify Manufacturing', kind: 'default', modal: 'notify', msg: 'Manufacturing planning notified of released drawing' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  mfgplan: [
    { key: 'assign', label: 'Assign Process Engineer', kind: 'default', modal: 'assign' },
    { key: 'createBom', label: 'Create BOM', kind: 'approve', modal: 'generate', doc: 'BOM.xlsx' },
    { key: 'updateBom', label: 'Update BOM', kind: 'default', modal: 'form', field: 'bom' },
    { key: 'cylinder', label: 'Create Cylinder Request', kind: 'default', modal: 'generate', doc: 'Cylinder request.pdf' },
    { key: 'store', label: 'Check Store Availability', kind: 'default', modal: 'notify', msg: 'Store availability checked — materials in stock' },
    { key: 'reserve', label: 'Reserve Materials', kind: 'default', modal: 'notify', msg: 'Materials reserved against this job' },
    { key: 'bin', label: 'Allocate BIN', kind: 'default', modal: 'form', field: 'binAllocation' },
    { key: 'sequence', label: 'Generate Process Sequence', kind: 'default', modal: 'generate', doc: 'Process sequence.xlsx' },
    { key: 'approve', label: 'Approve Planning', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  machining: [
    { key: 'start', label: 'Start Machining', kind: 'approve', modal: 'engine', engine: 'Submit' },
    { key: 'pause', label: 'Pause', kind: 'warn', modal: 'engine', engine: 'Hold' },
    { key: 'resume', label: 'Resume', kind: 'approve', modal: 'engine', engine: 'Resume' },
    { key: 'machine', label: 'Assign Machine', kind: 'default', modal: 'assign' },
    { key: 'operator', label: 'Assign Operator', kind: 'default', modal: 'assign' },
    { key: 'breakdown', label: 'Log Breakdown', kind: 'danger', modal: 'issue' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  quality: [
    { key: 'pass', label: 'Pass', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'fail', label: 'Fail', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'rework', label: 'Request Rework', kind: 'warn', modal: 'engine', engine: 'Return' },
    { key: 'upload', label: 'Upload Inspection', kind: 'default', modal: 'upload' },
    { key: 'ncr', label: 'Create NCR', kind: 'default', modal: 'generate', doc: 'NCR.pdf' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  coating: [
    { key: 'start', label: 'Start Coating', kind: 'approve', modal: 'engine', engine: 'Submit' },
    { key: 'complete', label: 'Complete', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'rework', label: 'Request Rework', kind: 'warn', modal: 'engine', engine: 'Return' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  assembly: [
    { key: 'allocate', label: 'Allocate Resources', kind: 'default', modal: 'assign' },
    { key: 'start', label: 'Start Assembly', kind: 'approve', modal: 'engine', engine: 'Submit' },
    { key: 'complete', label: 'Complete', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  finalqc: [
    { key: 'approve', label: 'Approve', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'reject', label: 'Reject', kind: 'danger', modal: 'engine', engine: 'Reject' },
    { key: 'return', label: 'Return Assembly', kind: 'warn', modal: 'engine', engine: 'Return' },
    { key: 'report', label: 'Generate QC Report', kind: 'default', modal: 'generate', doc: 'Final QC report.pdf' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
  dispatch: [
    { key: 'generate', label: 'Generate Dispatch', kind: 'approve', modal: 'generate', doc: 'Dispatch note.pdf' },
    { key: 'print', label: 'Print Dispatch Note', kind: 'default', modal: 'notify', msg: 'Dispatch note print job sent (demo)' },
    { key: 'markDispatched', label: 'Mark Dispatched', kind: 'default', modal: 'confirm' },
    { key: 'complete', label: 'Complete Job', kind: 'approve', modal: 'engine', engine: 'Approve' },
    { key: 'download', label: 'Download Documents', kind: 'ghost', modal: 'notify', msg: 'Document pack download started (demo)' },
    { key: 'issue', label: 'Create Issue', kind: 'default', modal: 'issue' },
  ],
}
