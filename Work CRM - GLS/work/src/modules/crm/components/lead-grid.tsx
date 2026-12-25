import * as React from 'react'
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  GitMerge,
  PhoneOff,
  Search,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  LEAD_STAGES,
  LEAD_STATUS_META,
  LEAD_TEMPERATURES,
  TEMP_META,
  type CrmLead,
  type LeadSource,
  type LeadStatus,
  type LeadTemperature,
  type SavedLeadView,
} from '@/modules/crm/types/crm'
import { exportLeadsToCsv, findDuplicateGroups } from '@/modules/crm/lib/crm-utils'

interface LeadGridProps {
  leads: CrmLead[]
  savedViews: SavedLeadView[]
  onSelectLead: (leadId: string) => void
  onUpdateLead: (id: string, patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>) => void
  onBulkUpdate: (ids: string[], patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>, addTag?: string) => void
  onSoftDelete: (id: string) => void
  onOpenImport: () => void
  onOpenMerge: () => void
  onSaveView: (view: Omit<SavedLeadView, 'id'>) => void
  onDeleteView: (id: string) => void
}

const ALL_COLUMNS = [
  { key: 'contact', label: 'Contact' },
  { key: 'phone', label: 'Phone' },
  { key: 'status', label: 'Status' },
  { key: 'temp', label: 'Temp' },
  { key: 'attempts', label: 'Attempts' },
  { key: 'source', label: 'Source' },
  { key: 'value', label: 'Value' },
  { key: 'followUp', label: 'Follow-Up' },
  { key: 'tags', label: 'Tags' },
] as const

type SortField = 'businessName' | 'status' | 'temperature' | 'attemptCount' | 'dealValue' | 'nextFollowUp'

const PAGE_SIZE = 25

export const LeadGrid: React.FC<LeadGridProps> = ({
  leads,
  savedViews,
  onSelectLead,
  onUpdateLead,
  onBulkUpdate,
  onSoftDelete,
  onOpenImport,
  onOpenMerge,
  onSaveView,
  onDeleteView,
}) => {
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<LeadStatus | 'all'>('all')
  const [tempFilter, setTempFilter] = React.useState<LeadTemperature | 'all'>('all')
  const [sourceFilter, setSourceFilter] = React.useState<LeadSource | 'all'>('all')
  const [hiddenCols, setHiddenCols] = React.useState<string[]>([])
  const [showColMenu, setShowColMenu] = React.useState(false)
  const [sortField, setSortField] = React.useState<SortField>('businessName')
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('asc')
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [bulkTag, setBulkTag] = React.useState('')
  const [bulkStatus, setBulkStatus] = React.useState<LeadStatus | ''>('')
  const [page, setPage] = React.useState(1)
  const [editingCell, setEditingCell] = React.useState<{ id: string; field: string } | null>(null)
  const [editValue, setEditValue] = React.useState('')

  const duplicateCount = React.useMemo(() => findDuplicateGroups(leads).length, [leads])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = leads.filter((l) => {
      if (l.deletedAt) return false
      if (statusFilter !== 'all' && l.status !== statusFilter) return false
      if (tempFilter !== 'all' && l.temperature !== tempFilter) return false
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false
      if (q) {
        const hay = `${l.businessName} ${l.contactName} ${l.email} ${l.phone} ${l.niche} ${l.tags.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    return [...list].sort((a, b) => {
      const av = a[sortField] ?? ''
      const bv = b[sortField] ?? ''
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv))
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [leads, search, statusFilter, tempFilter, sourceFilter, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const startEdit = (id: string, field: string, value: string) => {
    setEditingCell({ id, field })
    setEditValue(value)
  }

  const commitEdit = (id: string, field: string) => {
    if (!editingCell) return
    if (field === 'dealValue') {
      onUpdateLead(id, { dealValue: Number(editValue.replace(/[^0-9.]/g, '')) || 0 })
    } else if (field === 'contactName') {
      onUpdateLead(id, { contactName: editValue.trim() })
    } else if (field === 'phone') {
      onUpdateLead(id, { phone: editValue.trim() })
    } else if (field === 'nextFollowUp') {
      onUpdateLead(id, { nextFollowUp: editValue })
    }
    setEditingCell(null)
  }

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id))

  const toggleAllOnPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageRows.some((r) => r.id === id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageRows.map((r) => r.id)])))
    }
  }

  const isVisible = (col: string) => !hiddenCols.includes(col)

  const handleSaveCurrentView = () => {
    const name = window.prompt('Name this saved view:')?.trim()
    if (!name) return
    onSaveView({
      name,
      search,
      statusFilter,
      tempFilter,
      sourceFilter,
      hiddenColumns: hiddenCols,
    })
  }

  return (
    <div className="space-y-3">
      {/* Saved views strip */}
      {savedViews.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {savedViews.map((v) => (
            <div
              key={v.id}
              className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-brand-navy ring-1 ring-zinc-200/80"
            >
              <button
                type="button"
                onClick={() => {
                  setSearch(v.search ?? '')
                  setStatusFilter(v.statusFilter ?? 'all')
                  setTempFilter(v.tempFilter ?? 'all')
                  setSourceFilter(v.sourceFilter ?? 'all')
                  setHiddenCols(v.hiddenColumns ?? [])
                  setPage(1)
                }}
              >
                {v.name}
              </button>
              <button
                type="button"
                aria-label={`Delete view ${v.name}`}
                onClick={() => onDeleteView(v.id)}
                className="text-zinc-400 hover:text-rose-600"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-[22px] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search leads, phones, tags..."
              className="w-52 rounded-full border border-zinc-200/80 bg-white py-1.5 pr-3 pl-8 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as LeadStatus | 'all')
              setPage(1)
            }}
            className="rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[12px] text-brand-navy"
          >
            <option value="all">All stages</option>
            {LEAD_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={tempFilter}
            onChange={(e) => {
              setTempFilter(e.target.value as LeadTemperature | 'all')
              setPage(1)
            }}
            className="rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[12px] text-brand-navy"
          >
            <option value="all">All temps</option>
            {LEAD_TEMPERATURES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSaveCurrentView}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-600 hover:text-brand-navy"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save View
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-600 hover:text-brand-navy"
            >
              <Columns3 className="h-3.5 w-3.5" />
              Columns
            </button>
            {showColMenu && (
              <div className="absolute right-0 z-20 mt-1.5 w-44 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl">
                {ALL_COLUMNS.map((c) => (
                  <label
                    key={c.key}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-[12px] hover:bg-zinc-50"
                  >
                    <input
                      type="checkbox"
                      checked={isVisible(c.key)}
                      onChange={() =>
                        setHiddenCols((prev) =>
                          prev.includes(c.key)
                            ? prev.filter((k) => k !== c.key)
                            : [...prev, c.key],
                        )
                      }
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenMerge}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ring-1',
              duplicateCount > 0
                ? 'bg-amber-50 text-amber-800 ring-amber-200/80 hover:bg-amber-100'
                : 'bg-white text-zinc-600 ring-zinc-200/80 hover:text-brand-navy',
            )}
          >
            <GitMerge className="h-3.5 w-3.5" />
            Duplicates ({duplicateCount})
          </button>

          <button
            type="button"
            onClick={() => exportLeadsToCsv(filtered)}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1 rounded-full bg-brand-navy px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-navy/90"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-navy px-4 py-2.5 text-[12px] text-white">
          <span className="font-semibold">{selectedIds.length} selected</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as LeadStatus | '')}
            className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] text-white"
          >
            <option value="" className="text-brand-navy">Change stage...</option>
            {LEAD_STAGES.map((s) => (
              <option key={s} value={s} className="text-brand-navy">{s}</option>
            ))}
          </select>
          <input
            type="text"
            value={bulkTag}
            onChange={(e) => setBulkTag(e.target.value)}
            placeholder="Add tag..."
            className="w-32 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] text-white placeholder:text-white/60"
          />
          <button
            type="button"
            onClick={() => {
              onBulkUpdate(
                selectedIds,
                bulkStatus ? { status: bulkStatus } : {},
                bulkTag.trim() || undefined,
              )
              setBulkStatus('')
              setBulkTag('')
              setSelectedIds([])
            }}
            className="inline-flex items-center gap-1 rounded-full bg-brand-cyan px-3 py-1 text-[11px] font-bold text-brand-navy"
          >
            <Tag className="h-3 w-3" />
            Apply
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="ml-auto text-[11px] text-white/75 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="glass-surface overflow-x-auto rounded-[24px]">
        <table className="w-full min-w-[920px] text-left text-[12px]">
          <thead className="border-b border-zinc-200/70 bg-white/70 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
            <tr>
              <th className="sticky left-0 z-10 w-10 bg-white/95 px-3 py-3">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={toggleAllOnPage}
                  aria-label="Select all visible leads"
                />
              </th>
              <th
                onClick={() => toggleSort('businessName')}
                className="sticky left-10 z-10 min-w-[210px] cursor-pointer bg-white/95 px-3 py-3 hover:text-brand-navy"
              >
                Business {sortField === 'businessName' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </th>
              {isVisible('contact') && <th className="px-3 py-3">Contact</th>}
              {isVisible('phone') && <th className="px-3 py-3">Phone</th>}
              {isVisible('status') && (
                <th onClick={() => toggleSort('status')} className="cursor-pointer px-3 py-3 hover:text-brand-navy">
                  Stage
                </th>
              )}
              {isVisible('temp') && (
                <th onClick={() => toggleSort('temperature')} className="cursor-pointer px-3 py-3 hover:text-brand-navy">
                  Temp
                </th>
              )}
              {isVisible('attempts') && (
                <th onClick={() => toggleSort('attemptCount')} className="cursor-pointer px-3 py-3 text-right hover:text-brand-navy">
                  Calls
                </th>
              )}
              {isVisible('source') && <th className="px-3 py-3">Source</th>}
              {isVisible('value') && (
                <th onClick={() => toggleSort('dealValue')} className="cursor-pointer px-3 py-3 text-right hover:text-brand-navy">
                  Value
                </th>
              )}
              {isVisible('followUp') && (
                <th onClick={() => toggleSort('nextFollowUp')} className="cursor-pointer px-3 py-3 hover:text-brand-navy">
                  Follow-Up
                </th>
              )}
              {isVisible('tags') && <th className="px-3 py-3">Tags</th>}
              <th className="px-3 py-3 text-right">Trash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/60">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-4 py-10 text-center text-zinc-500">
                  No leads match your filters. Try clearing filters or importing a CSV.
                </td>
              </tr>
            ) : (
              pageRows.map((lead) => {
                const isSelected = selectedIds.includes(lead.id)
                const isEditingContact = editingCell?.id === lead.id && editingCell.field === 'contactName'
                const isEditingPhone = editingCell?.id === lead.id && editingCell.field === 'phone'
                const isEditingValue = editingCell?.id === lead.id && editingCell.field === 'dealValue'
                const isEditingFollow = editingCell?.id === lead.id && editingCell.field === 'nextFollowUp'

                return (
                  <tr
                    key={lead.id}
                    className={cn(
                      'group transition-colors hover:bg-cyan-50/30',
                      isSelected && 'bg-cyan-50/40',
                    )}
                  >
                    <td className="sticky left-0 z-10 bg-white/95 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(lead.id)
                              ? prev.filter((id) => id !== lead.id)
                              : [...prev, lead.id],
                          )
                        }
                        aria-label={`Select ${lead.businessName}`}
                      />
                    </td>
                    <td className="sticky left-10 z-10 bg-white/95 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead.id)}
                        className="flex max-w-[200px] items-center gap-1.5 text-left font-semibold text-brand-navy hover:text-brand-cyan-ink"
                      >
                        <span className="truncate">{lead.businessName}</span>
                        {lead.doNotCall && (
                          <span title="Do Not Call" className="inline-flex shrink-0 items-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            <PhoneOff className="mr-0.5 h-2.5 w-2.5" />
                            DNC
                          </span>
                        )}
                      </button>
                      <p className="truncate text-[10px] text-zinc-400">
                        {lead.niche || lead.country}
                      </p>
                    </td>

                    {isVisible('contact') && (
                      <td
                        className="cursor-text px-3 py-2.5 text-zinc-700"
                        onClick={() => !isEditingContact && startEdit(lead.id, 'contactName', lead.contactName)}
                      >
                        {isEditingContact ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(lead.id, 'contactName')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'Tab') commitEdit(lead.id, 'contactName')
                              if (e.key === 'Escape') setEditingCell(null)
                            }}
                            className="w-32 rounded border border-brand-cyan px-1.5 py-0.5 text-[12px]"
                          />
                        ) : (
                          lead.contactName || <span className="text-zinc-300">—</span>
                        )}
                      </td>
                    )}

                    {isVisible('phone') && (
                      <td
                        className="cursor-text px-3 py-2.5 tabular-nums text-zinc-700"
                        onClick={() => !isEditingPhone && startEdit(lead.id, 'phone', lead.phone)}
                      >
                        {isEditingPhone ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(lead.id, 'phone')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'Tab') commitEdit(lead.id, 'phone')
                              if (e.key === 'Escape') setEditingCell(null)
                            }}
                            className="w-32 rounded border border-brand-cyan px-1.5 py-0.5 text-[12px]"
                          />
                        ) : (
                          lead.phone || <span className="text-zinc-300">—</span>
                        )}
                      </td>
                    )}

                    {isVisible('status') && (
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Stage for ${lead.businessName}`}
                          value={lead.status}
                          onChange={(e) => onUpdateLead(lead.id, { status: e.target.value as LeadStatus })}
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                            LEAD_STATUS_META[lead.status].badge,
                          )}
                        >
                          {LEAD_STAGES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    )}

                    {isVisible('temp') && (
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Temperature for ${lead.businessName}`}
                          value={lead.temperature}
                          onChange={(e) =>
                            onUpdateLead(lead.id, { temperature: e.target.value as LeadTemperature })
                          }
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1',
                            TEMP_META[lead.temperature],
                          )}
                        >
                          {LEAD_TEMPERATURES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </td>
                    )}

                    {isVisible('attempts') && (
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-brand-navy">
                        {lead.attemptCount}
                      </td>
                    )}

                    {isVisible('source') && (
                      <td className="px-3 py-2.5 text-zinc-500">{lead.source}</td>
                    )}

                    {isVisible('value') && (
                      <td
                        className="cursor-text px-3 py-2.5 text-right font-semibold tabular-nums text-brand-navy"
                        onClick={() =>
                          !isEditingValue && startEdit(lead.id, 'dealValue', String(lead.dealValue))
                        }
                      >
                        {isEditingValue ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(lead.id, 'dealValue')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'Tab') commitEdit(lead.id, 'dealValue')
                              if (e.key === 'Escape') setEditingCell(null)
                            }}
                            className="w-20 rounded border border-brand-cyan px-1.5 py-0.5 text-right text-[12px]"
                          />
                        ) : (
                          `$${lead.dealValue.toLocaleString()}`
                        )}
                      </td>
                    )}

                    {isVisible('followUp') && (
                      <td
                        className="cursor-text px-3 py-2.5 tabular-nums text-zinc-600"
                        onClick={() =>
                          !isEditingFollow && startEdit(lead.id, 'nextFollowUp', lead.nextFollowUp)
                        }
                      >
                        {isEditingFollow ? (
                          <input
                            autoFocus
                            type="date"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(lead.id, 'nextFollowUp')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(lead.id, 'nextFollowUp')
                              if (e.key === 'Escape') setEditingCell(null)
                            }}
                            className="rounded border border-brand-cyan px-1.5 py-0.5 text-[11px]"
                          />
                        ) : (
                          lead.nextFollowUp || <span className="text-zinc-300">—</span>
                        )}
                      </td>
                    )}

                    {isVisible('tags') && (
                      <td className="px-3 py-2.5">
                        <div className="flex max-w-[160px] flex-wrap gap-1">
                          {lead.tags.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600"
                            >
                              {t}
                            </span>
                          ))}
                          {lead.tags.length > 2 && (
                            <span className="text-[10px] text-zinc-400">+{lead.tags.length - 2}</span>
                          )}
                        </div>
                      </td>
                    )}

                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onSoftDelete(lead.id)}
                        aria-label={`Move ${lead.businessName} to trash`}
                        className="rounded-full p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-1 text-[12px] text-zinc-500">
        <span>
          Showing {pageRows.length} of {filtered.length} active leads
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-semibold text-brand-navy tabular-nums">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
