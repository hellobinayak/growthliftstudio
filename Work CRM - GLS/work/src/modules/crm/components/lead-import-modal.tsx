import * as React from 'react'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react'
import type { CreateLeadInput } from '@/modules/crm/hooks/use-crm-store'
import type { CrmLead, LeadSource, LeadTemperature } from '@/modules/crm/types/crm'
import { normalizeEmail, normalizePhone, parseCsvText } from '@/modules/crm/lib/crm-utils'

interface LeadImportModalProps {
  open: boolean
  existingLeads: CrmLead[]
  onClose: () => void
  onImport: (
    inputs: CreateLeadInput[],
    duplicateMode: 'skip' | 'update' | 'create',
  ) => Promise<{ created: number; updated: number; skipped: number }>
}

const TARGET_FIELDS = [
  { key: 'businessName', label: 'Business / Company *' },
  { key: 'contactName', label: 'Contact Name' },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'niche', label: 'Industry / Niche' },
  { key: 'country', label: 'Location / Country' },
  { key: 'website', label: 'Website' },
  { key: 'source', label: 'Lead Source' },
  { key: 'temperature', label: 'Temperature (Hot/Warm/Cold)' },
  { key: 'dealValue', label: 'Deal Value' },
  { key: 'tags', label: 'Tags (comma/semicolon separated)' },
] as const

type FieldKey = (typeof TARGET_FIELDS)[number]['key']

function guessMapping(headers: string[]): Record<FieldKey, number> {
  const findIdx = (patterns: RegExp[]) =>
    headers.findIndex((h) => patterns.some((re) => re.test(h.trim().toLowerCase())))
  return {
    businessName: findIdx([/business/, /company/, /account/, /org/, /name/]),
    contactName: findIdx([/contact/, /owner/, /person/, /first.*name/, /full.*name/]),
    phone: findIdx([/phone/, /mobile/, /tel/, /cell/, /number/]),
    email: findIdx([/email/, /e-mail/, /mail/]),
    niche: findIdx([/niche/, /industry/, /trade/, /category/, /service/]),
    country: findIdx([/country/, /city/, /state/, /location/, /region/]),
    website: findIdx([/website/, /url/, /domain/, /site/]),
    source: findIdx([/source/, /channel/, /origin/]),
    temperature: findIdx([/temp/, /heat/, /warm/]),
    dealValue: findIdx([/value/, /amount/, /deal/, /price/, /budget/]),
    tags: findIdx([/tag/, /label/, /batch/]),
  }
}

export const LeadImportModal: React.FC<LeadImportModalProps> = ({
  open,
  existingLeads,
  onClose,
  onImport,
}) => {
  const [step, setStep] = React.useState<'upload' | 'map' | 'preview' | 'done'>('upload')
  const [fileName, setFileName] = React.useState('')
  const [headers, setHeaders] = React.useState<string[]>([])
  const [rows, setRows] = React.useState<string[][]>([])
  const [mapping, setMapping] = React.useState<Record<FieldKey, number>>({
    businessName: -1,
    contactName: -1,
    phone: -1,
    email: -1,
    niche: -1,
    country: -1,
    website: -1,
    source: -1,
    temperature: -1,
    dealValue: -1,
    tags: -1,
  })
  const [duplicateMode, setDuplicateMode] = React.useState<'skip' | 'update' | 'create'>('skip')
  const [batchTag, setBatchTag] = React.useState(() => `import-${new Date().toISOString().slice(0, 10)}`)
  const [importing, setImporting] = React.useState(false)
  const [summary, setSummary] = React.useState<{ created: number; updated: number; skipped: number } | null>(null)
  const [parseError, setParseError] = React.useState<string | null>(null)

  const reset = () => {
    setStep('upload')
    setFileName('')
    setHeaders([])
    setRows([])
    setSummary(null)
    setParseError(null)
  }

  if (!open) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError(null)
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '')
        const parsed = parseCsvText(text)
        if (parsed.headers.length === 0 || parsed.rows.length === 0) {
          setParseError('File looks empty or has no data rows. Export as CSV (UTF-8) from Google Sheets or Excel.')
          return
        }
        setHeaders(parsed.headers)
        setRows(parsed.rows)
        setMapping(guessMapping(parsed.headers))
        setStep('map')
      } catch (err) {
        setParseError(err instanceof Error ? err.message : 'Failed to parse CSV file.')
      }
    }
    reader.readAsText(file)
  }

  const mappedInputs = rows.map((row): { input: CreateLeadInput; error: string | null; isDuplicate: boolean } => {
    const get = (k: FieldKey) => (mapping[k] >= 0 ? (row[mapping[k]] ?? '').trim() : '')
    const businessName = get('businessName')
    const phone = get('phone')
    const email = get('email')
    const rawTags = get('tags')
      .split(/[;,]/)
      .map((t) => t.trim())
      .filter(Boolean)
    if (batchTag.trim()) rawTags.push(batchTag.trim())

    const rawSource = get('source')
    const source: LeadSource = (['Instagram', 'Facebook', 'LinkedIn', 'Cold Call', 'Website', 'Referral'] as const).includes(
      rawSource as LeadSource,
    )
      ? (rawSource as LeadSource)
      : 'Cold Call'

    const rawTemp = get('temperature')
    const temperature: LeadTemperature = (['Hot', 'Warm', 'Cold'] as const).includes(rawTemp as LeadTemperature)
      ? (rawTemp as LeadTemperature)
      : 'Warm'

    const normPhone = normalizePhone(phone)
    const normEmail = normalizeEmail(email)
    const isDuplicate = existingLeads.some(
      (l) =>
        !l.deletedAt &&
        ((normPhone.length >= 7 && normalizePhone(l.phone) === normPhone) ||
          (normEmail.includes('@') && normalizeEmail(l.email) === normEmail)),
    )

    const error = !businessName ? 'Missing Business / Company name' : null
    return {
      error,
      isDuplicate,
      input: {
        businessName,
        contactName: get('contactName'),
        phone,
        email,
        niche: get('niche'),
        country: get('country') || 'USA',
        website: get('website'),
        source,
        temperature,
        dealValue: Number(get('dealValue').replace(/[^0-9.]/g, '')) || 0,
        tags: Array.from(new Set(rawTags)),
        assignedTo: 'Binayak',
      },
    }
  })

  const validRows = mappedInputs.filter((r) => !r.error)
  const errorCount = mappedInputs.filter((r) => r.error).length
  const dupCount = validRows.filter((r) => r.isDuplicate).length

  const handleConfirmImport = async () => {
    setImporting(true)
    try {
      const res = await onImport(
        validRows.map((r) => r.input),
        duplicateMode,
      )
      setSummary(res)
      setStep('done')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Import leads wizard"
    >
      <div className="glass-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-white/95 shadow-2xl">
        <header className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-bold text-brand-navy">
                Import Leads Wizard
              </h2>
              <p className="text-[11px] text-zinc-500">
                Upload CSV (from Google Sheets or Excel) · Map columns · Detect duplicates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              reset()
              onClose()
            }}
            aria-label="Close import wizard"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'upload' && (
            <div className="space-y-4">
              {parseError && (
                <div className="flex items-center gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700 ring-1 ring-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {parseError}
                </div>
              )}
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-zinc-300 bg-zinc-50/70 px-6 py-12 text-center transition-colors hover:border-brand-cyan hover:bg-cyan-50/20">
                <Upload className="h-8 w-8 text-zinc-400" />
                <p className="mt-3 text-[13px] font-semibold text-brand-navy">
                  Choose a CSV file to import
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  In Google Sheets or Excel: File → Download / Save As → CSV (.csv)
                </p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {step === 'map' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-brand-navy">
                  {fileName} · {rows.length} rows detected
                </span>
                <button
                  type="button"
                  onClick={reset}
                  className="text-brand-cyan-ink hover:underline"
                >
                  Choose different file
                </button>
              </div>
              <div className="space-y-2.5">
                {TARGET_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2"
                  >
                    <label className="text-[12px] font-medium text-brand-navy">
                      {field.label}
                    </label>
                    <select
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value),
                        }))
                      }
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-[12px] text-brand-navy"
                    >
                      <option value={-1}>— Skip —</option>
                      {headers.map((h, i) => (
                        <option key={`${h}-${i}`} value={i}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="border-t border-zinc-200/70 pt-3">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Batch Tag (added to every imported lead)
                </label>
                <input
                  type="text"
                  value={batchTag}
                  onChange={(e) => setBatchTag(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px] text-brand-navy"
                />
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200/70">
                  <p className="font-display text-[20px] font-bold text-emerald-700 tabular-nums">
                    {validRows.length}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-800">Valid rows</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200/70">
                  <p className="font-display text-[20px] font-bold text-amber-800 tabular-nums">
                    {dupCount}
                  </p>
                  <p className="text-[11px] font-medium text-amber-900">Duplicates found</p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-3 ring-1 ring-rose-200/70">
                  <p className="font-display text-[20px] font-bold text-rose-700 tabular-nums">
                    {errorCount}
                  </p>
                  <p className="text-[11px] font-medium text-rose-800">Errors (skipped)</p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  How should duplicates (same phone or email) be handled?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'skip', label: 'Skip duplicates' },
                      { id: 'update', label: 'Merge / update' },
                      { id: 'create', label: 'Import anyway' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDuplicateMode(opt.id)}
                      className={
                        duplicateMode === opt.id
                          ? 'rounded-xl bg-brand-navy px-3 py-2 text-[12px] font-semibold text-white'
                          : 'rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px] font-medium text-zinc-600 hover:bg-zinc-50'
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-200/80">
                <table className="w-full min-w-[520px] text-left text-[11px]">
                  <thead className="bg-zinc-50 font-semibold text-zinc-500">
                    <tr>
                      <th className="px-3 py-2">Business</th>
                      <th className="px-3 py-2">Contact</th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {mappedInputs.slice(0, 8).map((r, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-medium text-brand-navy">
                          {r.input.businessName || '—'}
                        </td>
                        <td className="px-3 py-2 text-zinc-600">{r.input.contactName || '—'}</td>
                        <td className="px-3 py-2 text-zinc-600 tabular-nums">{r.input.phone || '—'}</td>
                        <td className="px-3 py-2">
                          {r.error ? (
                            <span className="text-rose-600">{r.error}</span>
                          ) : r.isDuplicate ? (
                            <span className="text-amber-700">Duplicate</span>
                          ) : (
                            <span className="text-emerald-700">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {step === 'done' && summary && (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <h3 className="mt-3 font-display text-[18px] font-bold text-brand-navy">
                Import Complete
              </h3>
              <p className="mt-1 text-[13px] text-zinc-600">
                Created <strong>{summary.created}</strong> · Updated <strong>{summary.updated}</strong> · Skipped <strong>{summary.skipped}</strong>
              </p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-zinc-200/80 bg-zinc-50/70 px-6 py-3.5">
          <div>
            {step === 'preview' && (
              <button
                type="button"
                onClick={() => setStep('map')}
                className="rounded-full px-4 py-2 text-[12px] font-semibold text-zinc-600 hover:bg-zinc-200/60"
              >
                Back
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {step === 'map' && (
              <button
                type="button"
                disabled={mapping.businessName < 0}
                onClick={() => setStep('preview')}
                className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-50"
              >
                Preview Import
              </button>
            )}
            {step === 'preview' && (
              <button
                type="button"
                disabled={importing || validRows.length === 0}
                onClick={() => void handleConfirmImport()}
                className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-50"
              >
                {importing ? 'Importing...' : `Import ${validRows.length} Leads`}
              </button>
            )}
            {step === 'done' && (
              <button
                type="button"
                onClick={() => {
                  reset()
                  onClose()
                }}
                className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white"
              >
                Done
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}
