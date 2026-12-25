import * as React from 'react'
import { GitMerge, X } from 'lucide-react'
import type { CrmLead } from '@/modules/crm/types/crm'
import { findDuplicateGroups } from '@/modules/crm/lib/crm-utils'

interface LeadMergeModalProps {
  open: boolean
  leads: CrmLead[]
  onClose: () => void
  onMerge: (primaryId: string, duplicateIds: string[]) => Promise<void>
}

export const LeadMergeModal: React.FC<LeadMergeModalProps> = ({
  open,
  leads,
  onClose,
  onMerge,
}) => {
  const [mergingKey, setMergingKey] = React.useState<string | null>(null)
  const [selectedPrimary, setSelectedPrimary] = React.useState<Record<string, string>>({})

  if (!open) return null

  const groups = findDuplicateGroups(leads)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Duplicate leads"
    >
      <div className="glass-surface flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-white/95 shadow-2xl">
        <header className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <GitMerge className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-bold text-brand-navy">
                Duplicate Detection & Merge
              </h2>
              <p className="text-[11px] text-zinc-500">
                Matched by normalized phone, email, or company. All history is preserved on merge.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close duplicate detector"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {groups.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 p-6 text-center text-[13px] font-medium text-emerald-800">
              No duplicate leads detected across normalized phone, email, or company name.
            </div>
          ) : (
            groups.map((g) => {
              const primaryId = selectedPrimary[g.key] || g.leads[0].id
              return (
                <div
                  key={`${g.reason}-${g.key}`}
                  className="rounded-2xl border border-zinc-200/80 bg-white p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200/70">
                      Matched by {g.reason}: {g.key}
                    </span>
                    <button
                      type="button"
                      disabled={mergingKey === g.key}
                      onClick={async () => {
                        setMergingKey(g.key)
                        try {
                          await onMerge(
                            primaryId,
                            g.leads.map((l) => l.id).filter((id) => id !== primaryId),
                          )
                        } finally {
                          setMergingKey(null)
                        }
                      }}
                      className="rounded-full bg-brand-navy px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-60"
                    >
                      {mergingKey === g.key ? 'Merging...' : 'Merge & Keep History'}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {g.leads.map((lead) => (
                      <label
                        key={lead.id}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/70 px-3 py-2 text-[12px]"
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name={`primary-${g.key}`}
                            checked={primaryId === lead.id}
                            onChange={() =>
                              setSelectedPrimary((prev) => ({ ...prev, [g.key]: lead.id }))
                            }
                          />
                          <span>
                            <strong className="text-brand-navy">{lead.businessName}</strong>
                            <span className="ml-2 text-zinc-500">
                              {lead.contactName || 'No contact'} · {lead.phone || lead.email || '—'}
                            </span>
                          </span>
                        </span>
                        <span className="text-[10px] font-semibold text-zinc-500">
                          {primaryId === lead.id ? 'Keep Primary' : 'Merge Into Primary'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
