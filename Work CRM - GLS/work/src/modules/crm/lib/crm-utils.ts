import type { CrmLead } from '@/modules/crm/types/crm'

export function normalizePhone(raw: string): string {
  return (raw || '').replace(/[^0-9]/g, '')
}

export function normalizeEmail(raw: string): string {
  return (raw || '').trim().toLowerCase()
}

export function normalizeCompany(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/\b(llc|inc|ltd|corp|co|company|services|service|solutions)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
}

export function getTodayKey(): string {
  const dt = new Date()
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const d = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysKey(days: number): string {
  const dt = new Date()
  dt.setDate(dt.getDate() + days)
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const d = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getLocalDayPrefix(iso: string | null | undefined): string {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10)
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const d = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export interface DuplicateGroup {
  key: string
  reason: 'Phone' | 'Email' | 'Company'
  leads: CrmLead[]
}

export function findDuplicateGroups(leads: CrmLead[]): DuplicateGroup[] {
  const active = leads.filter((l) => !l.deletedAt)
  const byPhone = new Map<string, CrmLead[]>()
  const byEmail = new Map<string, CrmLead[]>()
  const byCompany = new Map<string, CrmLead[]>()

  for (const lead of active) {
    const p = normalizePhone(lead.phone)
    if (p.length >= 7) {
      byPhone.set(p, [...(byPhone.get(p) ?? []), lead])
    }
    const e = normalizeEmail(lead.email)
    if (e.includes('@')) {
      byEmail.set(e, [...(byEmail.get(e) ?? []), lead])
    }
    const c = normalizeCompany(lead.businessName || lead.companyName)
    if (c.length >= 4) {
      byCompany.set(c, [...(byCompany.get(c) ?? []), lead])
    }
  }

  const groups: DuplicateGroup[] = []
  const seenSignatures = new Set<string>()

  const pushGroups = (map: Map<string, CrmLead[]>, reason: DuplicateGroup['reason']) => {
    for (const [key, list] of map.entries()) {
      if (list.length < 2) continue
      const sig = list.map((l) => l.id).sort().join('|')
      if (seenSignatures.has(sig)) continue
      seenSignatures.add(sig)
      groups.push({ key, reason, leads: list })
    }
  }

  pushGroups(byPhone, 'Phone')
  pushGroups(byEmail, 'Email')
  pushGroups(byCompany, 'Company')
  return groups
}

/**
 * Simple RFC-4180 CSV parser supporting quoted commas, escaped quotes, and CRLF.
 */
export function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const clean = text.replace(/^\uFEFF/, '')
  const lines: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]
    const next = clean[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim())
      if (row.some((c) => c !== '')) lines.push(row)
      row = []
      cell = ''
      i += 1
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim())
      if (row.some((c) => c !== '')) lines.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim())
    if (row.some((c) => c !== '')) lines.push(row)
  }

  if (lines.length === 0) return { headers: [], rows: [] }
  return { headers: lines[0], rows: lines.slice(1) }
}

/**
 * Formula-injection safe CSV cell escaping (Excel / Google Sheets).
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '')
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

export function exportLeadsToCsv(leads: CrmLead[], filename = 'work-leads-export.csv') {
  const headers = [
    'Business Name',
    'Contact Name',
    'Email',
    'Phone',
    'Niche',
    'Country',
    'Website',
    'Source',
    'Status',
    'Temperature',
    'Qualification',
    'Priority',
    'Attempts',
    'Do Not Call',
    'Deal Value',
    'Tags',
    'Next Follow-Up',
    'Last Contact',
  ]

  const rows = leads.map((l) => [
    l.businessName,
    l.contactName,
    l.email,
    l.phone,
    l.niche,
    l.country,
    l.website,
    l.source,
    l.status,
    l.temperature,
    l.qualification,
    l.priority,
    l.attemptCount,
    l.doNotCall ? 'Yes' : 'No',
    l.dealValue,
    l.tags.join('; '),
    l.nextFollowUp,
    l.lastContactAt ? getLocalDayPrefix(l.lastContactAt) : '',
  ])

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
