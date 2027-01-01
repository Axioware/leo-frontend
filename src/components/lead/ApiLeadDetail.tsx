import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Link, useLocation, useParams } from 'react-router-dom'
import { PageContainer } from '@/components/page/PageContainer'
import { DealEditing } from '@/components/lead/DealEditing'
import { DealExpenses } from '@/components/lead/DealExpenses'
import { LeadNotes } from '@/components/lead/LeadNotes'
import { LeadStageControl } from '@/components/lead/LeadStageControl'
import { LeadTags } from '@/components/lead/LeadTags'
import { formatDecimalUsd } from '@/lib/board-view'
import {
  MONEY_FIELDS, addressLine, calendarDate, classifyLeadFailure, currentDealOf, dealRows, keyLabel, leadKeys, leadTitle, orderedContacts, orderedPoints, personName,
  shouldRetryLeadRead, temperatureLabel, type DealRow,
} from '@/lib/lead-detail'
import { apiClient } from '@/services/api/client'
import { fetchLead } from '@/services/api/leads'
import { useAuthStore } from '@/stores/auth.store'
import type { CurrentDeal, LeadContactLink, LeadDetail } from '@/types/api/lead'

const backLink = 'inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 text-xs hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'
const card = 'rounded-xl border border-line bg-surface p-4'

/** An ISO timestamp as "Dec 30, 2026", or null when it can't be read. */
function day(iso: string | null | undefined): string | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isNaN(t) ? null : format(t, 'MMM d, yyyy')
}

/** Where "Back" goes: the board the lead was opened from (router state), when it is one. */
function useBackTo(): string | null {
  const from = (useLocation().state as { from?: unknown } | null)?.from
  return typeof from === 'string' && /^\/(pipeline|transactions)(\?|$)/.test(from) ? from : null
}

function BackLinks() {
  const backTo = useBackTo()
  if (backTo) return <Link to={backTo} className={backLink}>Back to the board</Link>
  return (
    <div className="flex flex-wrap gap-2">
      <Link to="/pipeline" className={backLink}>Back to Sales</Link>
      <Link to="/transactions" className={backLink}>Back to Operations</Link>
    </div>
  )
}

function Notice({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  // Only the heading and message are announced; the controls stay outside the live region.
  return (
    <PageContainer>
      <div className="flex flex-col items-center gap-3 px-6 py-16 text-center" data-testid="lead-notice">
        <div role="status" className="flex flex-col items-center gap-3" data-testid="lead-notice-announcement">
          <h1 className="text-page-title">{title}</h1>
          {children && <p className="max-w-md text-xs text-muted">{children}</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-2">{action}<BackLinks /></div>
      </div>
    </PageContainer>
  )
}

/**
 * D1a-1: /leads/:id in API mode. The lead is read from the server for the signed-in member's
 * current company (never from the demo store); the session's client handles the token and its one
 * refresh. Only what LeadDetailSerializer sends is shown. D1a-2: the stage chip under the lead name
 * moves the lead (LeadStageControl); nothing else is editable. D2.2c-4: the lead's open Deal
 * (`current_deal`) is shown when it has one; after a hand-off the lead is read again (the move
 * invalidates its detail), so its stage, deal and seats are the server's.
 */
export function ApiLeadDetail() {
  const { id = '' } = useParams()
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const query = useQuery({
    queryKey: leadKeys.detail(companyId ?? '', id),
    queryFn: ({ signal }) => fetchLead(apiClient.get, companyId as string, id, signal),
    enabled: companyId !== null && id !== '',
    retry: shouldRetryLeadRead,
    // Always read the lead when the page opens, whatever the cache holds (the app default would
    // serve a copy up to a minute old). A cached copy is never shown as current: until this page's
    // own read has answered, it shows the loading state (below).
    staleTime: 0,
    refetchOnMount: 'always',
  })

  if (companyId === null || query.isPending || !query.isFetchedAfterMount) {
    const waiting = query.fetchStatus === 'paused'
    return (
      <PageContainer>
        <p role="status" className="px-6 py-16 text-center text-xs text-muted" data-testid="lead-loading">
          {waiting ? 'Waiting for a connection to load the lead…' : 'Loading the lead…'}
        </p>
      </PageContainer>
    )
  }
  if (query.isError) {
    const failure = classifyLeadFailure(query.error)
    if (failure.kind === 'notFound') {
      return <Notice title="Lead not found">This lead doesn't exist, was deleted, or isn't available to you.</Notice>
    }
    if (failure.kind === 'noAccess') return <Notice title="No access to leads">You don't have permission to view leads in this workspace.</Notice>
    if (failure.kind === 'sessionEnded') return <Notice title="Your session has ended">Sign in again to view this lead.</Notice>
    return (
      <Notice
        title="The lead couldn't be loaded"
        action={<button type="button" onClick={() => void query.refetch()} className={backLink}>Try again</button>}
      >
        {failure.message}
      </Notice>
    )
  }
  return <LeadView lead={query.data} refreshing={query.isFetching} />
}

function LeadView({ lead, refreshing }: { lead: LeadDetail; refreshing: boolean }) {
  const temperature = temperatureLabel(lead.temperature)
  const since = day(lead.stage_entered_at)
  return (
    <PageContainer>
      <div className="mx-auto max-w-[1040px] space-y-4 px-4 py-4 sm:px-6" data-testid="lead-detail" data-lead-id={lead.id} data-lead-version={lead.version} aria-busy={refreshing || undefined}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-page-title">{leadTitle(lead)}</h1>
            <LeadStageControl lead={lead} />
            <p className="text-xs text-muted" data-testid="lead-position">
              Lead #{lead.number} · {lead.board.name} · {lead.stage.name}{since ? ` · in stage since ${since}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-1.5" data-testid="lead-chips">
              {lead.archived_at && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11px]">Archived {day(lead.archived_at)}</span>}
              {temperature && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11px]">{temperature}</span>}
              {lead.source && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11px]" data-testid="lead-source-chip"><span className="sr-only">Source: </span>{lead.source.name}</span>}
              {lead.vendor && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11px]" data-testid="lead-vendor-chip"><span className="sr-only">Vendor: </span>{lead.vendor.name}</span>}
              {/* D2.4b-1: the tags after the source and vendor chips [LEO], and the "Tags on this deal" picker. */}
              <LeadTags lead={lead} />
            </div>
          </div>
          <BackLinks />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <DealCard lead={lead} deal={currentDealOf(lead)} />

          <section aria-labelledby="lead-contacts" className={card}>
            <h2 id="lead-contacts" className="mb-2 text-sm font-medium">Contacts</h2>
            {lead.contacts.length === 0 ? <p className="text-xs text-muted">No contacts yet.</p> : (
              <ul className="space-y-3">{orderedContacts(lead.contacts).map((c) => <ContactItem key={c.id} link={c} />)}</ul>
            )}
          </section>

          <section aria-labelledby="lead-properties" className={card}>
            <h2 id="lead-properties" className="mb-2 text-sm font-medium">Properties</h2>
            {lead.properties.length === 0 ? <p className="text-xs text-muted">No properties yet.</p> : (
              <ul className="space-y-2">
                {lead.properties.map((p) => (
                  <li key={p.id} className="text-xs" data-property-id={p.property.id}>
                    {addressLine(p.property) ?? 'No address yet'}{p.is_primary && <span className="text-muted"> · Primary</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="lead-numbers" className={card}>
            <h2 id="lead-numbers" className="mb-2 text-sm font-medium">Numbers</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {MONEY_FIELDS.map(([field, label]) => (
                <div key={field} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd data-money={field}>{formatDecimalUsd(lead[field]) ?? '—'}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="lead-details" className={card}>
            <h2 id="lead-details" className="mb-2 text-sm font-medium">Details</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <dt className="text-muted">Source</dt><dd>{lead.source?.name ?? '—'}</dd>
              <dt className="text-muted">Channel</dt><dd>{lead.channel?.name ?? '—'}</dd>
              <dt className="text-muted">Vendor</dt><dd>{lead.vendor?.name ?? '—'}</dd>
              <dt className="text-muted">Created</dt><dd>{day(lead.created_at) ?? '—'}</dd>
              <dt className="text-muted">Updated</dt><dd>{day(lead.updated_at) ?? '—'}</dd>
            </dl>
            {lead.seats.length > 0 && (
              <>
                <h3 className="mt-3 mb-1 text-xs font-medium">Seats</h3>
                <ul className="space-y-1 text-xs" data-testid="lead-seats">
                  {lead.seats.map((s) => (
                    <li key={`${s.role}|${s.membership_id}`}>{keyLabel(s.role)}{day(s.assigned_at) ? <span className="text-muted"> · assigned {day(s.assigned_at)}</span> : null}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <ToolsSection lead={lead} />
      </div>
    </PageContainer>
  )
}

/**
 * D2.4a-1: Tools, below the cards. LEO keeps team notes under Tools → Team [LEO]; only Team is
 * backed by this backend so far, so it is the one tab [PROP: the other Tools tabs come with their modules].
 */
function ToolsSection({ lead }: { lead: LeadDetail }) {
  return (
    <section aria-labelledby="lead-tools" className={card} data-testid="lead-tools">
      <h2 id="lead-tools" className="mb-2 text-sm font-medium">Tools</h2>
      <div role="tablist" aria-label="Tools" className="mb-3 flex gap-1 border-b border-line">
        <button type="button" role="tab" id="lead-tools-team-tab" aria-selected="true" aria-controls="lead-tools-team" className="-mb-px border-b-2 border-brand px-3 py-2 text-xs font-medium">Team</button>
      </div>
      <div role="tabpanel" id="lead-tools-team" aria-labelledby="lead-tools-team-tab">
        <LeadNotes lead={lead} />
      </div>
    </section>
  )
}

function dealValue(row: DealRow): string | null {
  if (row.value === null) return null
  if (row.kind === 'money') return formatDecimalUsd(row.value)
  if (row.kind === 'date') return calendarDate(row.value)
  if (row.kind === 'timestamp') return day(row.value)
  return row.value
}

/** The Deal fields the Acquisitions section shows (and edits), so the summary above it leaves them out. */
const IN_ACQUISITIONS = new Set<string>(['deal_type', 'contract_price', 'listed_at', 'projected_fee'])

/**
 * The lead's current Deal (open, else the latest cancelled or closed one, D2.3b-1), or "No deal yet."
 * Values are the server's; unset ones show "—". The summary (status, dates) is followed by
 * Acquisitions and Dispositions (D2.3b-1 editing) and the Expenses and Profit (D2.3b-2).
 */
function DealCard({ lead, deal }: { lead: LeadDetail; deal: CurrentDeal | null }) {
  return (
    <section aria-labelledby="lead-deal" className={card} data-testid="lead-deal" data-deal-id={deal?.id}>
      <h2 id="lead-deal" className="mb-2 text-sm font-medium">Deal</h2>
      {!deal ? <p className="text-xs text-muted">No deal yet.</p> : (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {dealRows(deal).filter((row) => !IN_ACQUISITIONS.has(row.field)).map((row) => (
              <div key={row.field} className="contents">
                <dt className="text-muted">{row.label}</dt>
                <dd data-deal-field={row.field}>{dealValue(row) ?? '—'}</dd>
              </div>
            ))}
          </dl>
          <DealEditing lead={lead} deal={deal} />
          <DealExpenses lead={lead} deal={deal} />
        </>
      )}
    </section>
  )
}

function ContactItem({ link }: { link: LeadContactLink }) {
  const person = link.contact
  const meta = [keyLabel(link.role), keyLabel(link.side), link.label.trim(), link.is_primary ? 'Primary' : ''].filter(Boolean)
  return (
    <li className="space-y-1 text-xs" data-contact-id={person.id}>
      <p className="font-medium">{personName(person) ?? 'Unnamed contact'}</p>
      {meta.length > 0 && <p className="text-muted">{meta.join(' · ')}</p>}
      {person.points.length > 0 && (
        <ul className="space-y-0.5">
          {orderedPoints(person.points).map((p) => (
            <li key={p.id}>
              <a href={p.kind === 'phone' ? `tel:${p.value}` : `mailto:${p.value}`} className="hover:underline">{p.value}</a>
              {[p.label.trim(), p.is_primary ? 'Primary' : '', p.do_not_disturb ? 'Do not disturb' : ''].filter(Boolean).map((x) => <span key={x} className="text-muted"> · {x}</span>)}
            </li>
          ))}
        </ul>
      )}
      {person.notes.trim() && <p className="whitespace-pre-line text-muted">{person.notes}</p>}
    </li>
  )
}
