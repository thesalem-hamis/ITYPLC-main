import { ChevronLeft, ChevronRight, Mail, Search } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'

import { DESIGNATIONS } from '@/types/domain'

import type { PaymentParticipant } from './api'
import { feeForDesignation } from './fees'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const inputClass = 'h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
]
const PAGE_SIZES = [10, 25, 50, 100]

function avatarTone(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) out.push('gap')
    out.push(page)
  })
  return out
}

interface Props {
  rows: PaymentParticipant[] | undefined
  loading: boolean
  failed: boolean
  selectedIds: Set<string>
  onSelectionChange: (next: Set<string>) => void
  /** Must throw on failure so the inline editor stays open. */
  onSaveEmail: (registrationId: string, email: string) => Promise<void>
}

export function EligibleParticipantsTable({ rows, loading, failed, selectedIds, onSelectionChange, onSaveEmail }: Props) {
  const [search, setSearch] = useState('')
  const [designation, setDesignation] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return (rows ?? []).filter((row) => {
      if (designation && row.designation !== designation) return false
      if (!needle) return true
      return `${row.title} ${row.first_name} ${row.surname} ${row.email ?? ''} ${row.designation ?? ''}`.toLowerCase().includes(needle)
    })
  }, [rows, search, designation])

  const totalPages = Math.max(Math.ceil(filtered.length / pageSize), 1)
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const pageRows = filtered.slice(start, start + pageSize)
  const selectable = pageRows.filter((row) => feeForDesignation(row.designation) !== undefined)
  const allSelected = selectable.length > 0 && selectable.every((row) => selectedIds.has(row.id))
  const someSelected = selectable.some((row) => selectedIds.has(row.id))

  function toggle(id: string, checked: boolean) {
    const next = new Set(selectedIds)
    if (checked) next.add(id)
    else next.delete(id)
    onSelectionChange(next)
  }

  function togglePage(checked: boolean) {
    const next = new Set(selectedIds)
    for (const row of selectable) {
      if (checked) next.add(row.id)
      else next.delete(row.id)
    }
    onSelectionChange(next)
  }

  async function saveEmail() {
    if (!editingId) return
    setSaving(true)
    setEmailError(null)
    try {
      await onSaveEmail(editingId, draft)
      setEditingId(null)
      setDraft('')
    } catch (error) {
      setEmailError(error instanceof Error ? error.message : 'The email could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  // Enter inside these inputs must never submit the surrounding payment form.
  function blockEnter(event: KeyboardEvent<HTMLInputElement>, action?: () => void) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    action?.()
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="grid gap-3 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          {/* <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden><Users className="size-4.5" /></span> */}
          <div>
            <h2 className="font-semibold">Eligible Participants</h2>
            <p className="text-xs text-muted-foreground">Select the delegates you are remitting for.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-48 flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <label className="sr-only" htmlFor="eligible-search">Search participants</label>
            <input
              id="eligible-search"
              className={`${inputClass} w-full pl-9`}
              placeholder="Search by name, email or designation…"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              onKeyDown={blockEnter}
            />
          </div>
          <label className="sr-only" htmlFor="eligible-designation">Filter by designation</label>
          <select
            id="eligible-designation"
            className={`${inputClass} max-w-56`}
            value={designation}
            onChange={(event) => { setDesignation(event.target.value); setPage(1) }}
          >
            <option value="">All Designations</option>
            {DESIGNATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>

      {failed ? <p role="alert" className="border-t border-border p-5 text-sm text-destructive">Participants could not be loaded. Refresh and try again.</p> : null}
      {loading ? <p className="border-t border-border p-5 text-sm text-muted-foreground">Loading participants…</p> : null}
      {!loading && !failed && filtered.length === 0 ? (
        <p className="border-t border-border p-5 text-sm text-muted-foreground">No eligible participants match your filters.</p>
      ) : null}

      {pageRows.length > 0 ? (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="w-11 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    className={`size-4 accent-primary ${focusRing}`}
                    checked={allSelected}
                    ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected }}
                    onChange={(event) => togglePage(event.target.checked)}
                  />
                </th>
                <th className="px-2 py-2.5 font-semibold">Delegate</th>
                <th className="px-3 py-2.5 font-semibold">Designation</th>
                <th className="px-4 py-2.5 text-right font-semibold">Fee (Espees)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageRows.map((row) => {
                const fee = feeForDesignation(row.designation)
                const fullName = `${row.first_name} ${row.surname}`
                const contact = row.email ?? row.guardian_email
                const selected = selectedIds.has(row.id)
                return (
                  <tr key={row.id} className={selected ? 'bg-primary/5' : 'hover:bg-muted/30'}>
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        className={`size-4 accent-primary ${focusRing}`}
                        checked={selected}
                        disabled={fee === undefined}
                        title={fee === undefined ? 'Unrecognised designation: no approved fee' : undefined}
                        onChange={(event) => toggle(row.id, event.target.checked)}
                        aria-label={`Include ${fullName}`}
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-3">
                        <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold ${avatarTone(row.id)}`}>
                          {`${row.first_name[0] ?? ''}${row.surname[0] ?? ''}`.toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold">{row.title} {fullName}</p>
                          {editingId === row.id ? (
                            <div className="mt-1 flex items-center gap-2">
                              <label className="sr-only" htmlFor={`email-${row.id}`}>Participant email</label>
                              <input
                                id={`email-${row.id}`}
                                type="email"
                                maxLength={254}
                                autoFocus
                                className={`${inputClass} h-8 w-52 text-xs`}
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                onKeyDown={(event) => blockEnter(event, () => void saveEmail())}
                              />
                              <button type="button" disabled={saving} onClick={() => void saveEmail()} className={`rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}>
                                {saving ? 'Saving…' : 'Save'}
                              </button>
                              <button type="button" onClick={() => { setEditingId(null); setEmailError(null) }} className={`text-xs text-muted-foreground ${focusRing}`}>Cancel</button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setEditingId(row.id); setDraft(row.email ?? ''); setEmailError(null) }}
                              className={`inline-flex max-w-full items-center gap-1 text-xs ${contact ? 'text-muted-foreground' : 'font-semibold text-amber-700 dark:text-amber-400'} ${focusRing}`}
                            >
                              <Mail aria-hidden className="size-3 shrink-0" />
                              <span className="truncate">{contact ?? 'Add email'}</span>
                            </button>
                          )}
                          {editingId === row.id && emailError ? <p role="alert" className="mt-1 text-xs text-destructive">{emailError}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{row.designation ?? 'No designation'}</td>
                    <td className="px-4 py-2.5 text-right text-sm font-medium tabular-nums">
                      {fee ?? <span className="text-xs font-semibold text-destructive">Fee needed</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {filtered.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>Showing {start + 1}–{Math.min(start + pageSize, filtered.length)} of {filtered.length.toLocaleString()} delegates</span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1" role="navigation" aria-label="Participant pages">
              <button type="button" aria-label="Previous page" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className={`grid size-7 place-items-center rounded-full border border-border disabled:opacity-40 ${focusRing}`}>
                <ChevronLeft aria-hidden className="size-3.5" />
              </button>
              {pageWindow(safePage, totalPages).map((item, index) =>
                item === 'gap' ? (
                  <span key={`gap-${index}`} aria-hidden className="px-1">…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === safePage ? 'page' : undefined}
                    onClick={() => setPage(item)}
                    className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${item === safePage ? 'bg-primary text-primary-foreground' : 'border border-border hover:bg-muted'} ${focusRing}`}
                  >
                    {item}
                  </button>
                ),
              )}
              <button type="button" aria-label="Next page" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)} className={`grid size-7 place-items-center rounded-full border border-border disabled:opacity-40 ${focusRing}`}>
                <ChevronRight aria-hidden className="size-3.5" />
              </button>
            </div>
            <label className="flex items-center gap-1.5">
              Page size:
              <select className="h-7 rounded-lg border border-border bg-background px-1.5 text-xs" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1) }}>
                {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          </div>
        </div>
      ) : null}
    </section>
  )
}


