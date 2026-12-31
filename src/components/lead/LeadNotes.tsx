import { useEffect, useId, useRef, useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useCan } from '@/hooks/useCan'
import { leadKeys, shouldRetryLeadRead } from '@/lib/lead-detail'
import {
  canAddNotes, canPinNotes, canRewriteNote, checkNoteBody, classifyNoteFailure, isInvalidPage, markInvalidPage, mergeNotePages, noteAuthorLabel, splitPinned,
  NOTE_MAX, type NoteFailure, type NoteViewer,
} from '@/lib/lead-notes'
import { apiClient } from '@/services/api/client'
import { toApiError } from '@/services/api/errors'
import { addNote, deleteNote, fetchNotesPage, nextNotesPath, updateNote } from '@/services/api/notes'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'
import type { LeadDetail, LeadNote, LeadNotePage } from '@/types/api/lead'

const control = 'w-full rounded-lg border border-line bg-paper px-3 py-2 text-xs outline-none focus-visible:border-brand aria-invalid:border-danger'
const smallButton = 'h-7 rounded-md border border-line px-2.5 text-[11px] hover:bg-ink/10 disabled:opacity-50'
const primaryButton = 'h-7 rounded-md bg-brand-strong px-2.5 text-[11px] font-medium text-white disabled:opacity-50'

/**
 * A page with the path of the page after it (null: the last). When the server's next link could not
 * be used, `linkError` says so: the page itself is still shown, only Load more is unavailable.
 */
interface NotesPage { page: LeadNotePage; nextPath: string | null; linkError: string | null }

function when(iso: string): string {
  const t = Date.parse(iso)
  return Number.isNaN(t) ? '' : format(t, 'MMM d, yyyy, h:mm a')
}

/** Which note a control acts on, for its accessible name and the delete confirmation (never the text itself). */
const noteContext = (note: LeadNote) => `note by ${noteAuthorLabel(note)}${when(note.created_at) ? `, ${when(note.created_at)}` : ''}`

/**
 * D2.4a-1: the lead's Team notes (Tools → Team in LEO) on the API Lead Detail page.
 *
 *   - Read: GET leads/{id}/notes/ (its own query, leadKeys.notes); Load more asks for the next page
 *     number (nextNotesPath: the server's link is never followed to its origin). Pages are merged by
 *     note id. A LATER page past the end (DRF's code-less 404) trims the list to page one and reads
 *     it again, once per failure; on page one such a 404 is an ordinary error (no automatic reload).
 *     Load more waits while any read is running, so it never cancels the refresh after a write.
 *   - Pinned notes are shown in a strip above the list and not repeated in it [LEO]; both keep the
 *     server's order, newest first. Plain text, line breaks kept; author and time; "System" when a
 *     note has no author.
 *   - Writes: add (leads.edit), pin / unpin (leads.edit), edit and delete (leads.edit and the
 *     author or an Admin). Each is sent once (a second submit while one is in flight is ignored);
 *     afterwards the notes are read again. A note write never touches the lead detail (notes do not
 *     change the lead's version). A failure is shown once, beside the form, and the text being
 *     written is kept, also when the note being edited has been deleted meanwhile.
 *   - Not here (no backend support, or not researched): replies, mentions, formatting, templates,
 *     audience, note tags, dictation, read marks.
 */
export function LeadNotes({ lead }: { lead: LeadDetail }) {
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const membership = useAuthStore((s) => s.context?.membership ?? null)
  const viewer: NoteViewer = { membershipId: membership?.id ?? null, isAdmin: membership?.access_level === 'admin', canEdit: useCan('leads.edit') }
  const queryClient = useQueryClient()
  const key = leadKeys.notes(companyId ?? '', lead.id)
  const ids = useId()

  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: async ({ pageParam, signal }): Promise<NotesPage> => {
      let page: LeadNotePage
      try {
        page = await fetchNotesPage(apiClient.get, companyId as string, lead.id, pageParam, signal)
      } catch (error) {
        throw markInvalidPage(error, pageParam !== null)
      }
      try {
        return { page, nextPath: nextNotesPath(companyId as string, lead.id, page), linkError: null }
      } catch (error) {
        return { page, nextPath: null, linkError: toApiError(error).detail }
      }
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextPath ?? undefined,
    enabled: companyId !== null,
    retry: shouldRetryLeadRead,
    staleTime: 0,
  })

  // A later page past the end: the notes changed since the earlier pages were read. Keep page one on
  // screen, drop the rest, and read page one again: once per failure (page one never fails this way).
  const handledFailure = useRef(0)
  const invalidPage = query.isError && isInvalidPage(query.error)
  useEffect(() => {
    if (!invalidPage || handledFailure.current === query.errorUpdatedAt) return
    handledFailure.current = query.errorUpdatedAt
    queryClient.setQueryData<InfiniteData<NotesPage, string | null>>(key, (data) => (data ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } : data))
    void queryClient.invalidateQueries({ queryKey: key, exact: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invalidPage, query.errorUpdatedAt])

  const [draft, setDraft] = useState('')
  const [composerError, setComposerError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: string; text: string; error: string | null } | null>(null)
  const [orphan, setOrphan] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<LeadNote | null>(null)
  const [failure, setFailure] = useState<NoteFailure | null>(null)
  // A submit while the same write is in flight is ignored (the disabled button is not relied on).
  const adding = useRef(false)
  const saving = useRef(false)

  const refresh = () => queryClient.invalidateQueries({ queryKey: key, exact: true })
  // A failure is shown once: beside the form (a field error) or in the one alert line. No toast.
  const failed = (error: unknown): NoteFailure => {
    const f = classifyNoteFailure(error)
    setFailure(f.field ? null : f)
    if (f.reload) void refresh()
    return f
  }

  const add = useMutation({
    mutationFn: (body: string) => addNote(apiClient.post, companyId as string, lead.id, { body }),
    onSuccess: () => { setDraft(''); setComposerError(null); setFailure(null); useUiStore.getState().showToast('Note added.'); void refresh() },
    onError: (error) => { const f = failed(error); if (f.field) setComposerError(f.field) },
    onSettled: () => { adding.current = false },
  })
  const edit = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => updateNote(apiClient.patch, companyId as string, lead.id, id, { body }),
    onSuccess: () => { setEditing(null); setFailure(null); useUiStore.getState().showToast('Note saved.'); void refresh() },
    onError: (error, vars) => {
      const f = failed(error)
      if (f.field) setEditing((e) => (e ? { ...e, error: f.field ?? null } : e))
      // The note was deleted meanwhile: its editor goes with it, but the unsaved text is kept to copy.
      if (toApiError(error).code === 'note_not_found') { setEditing(null); setOrphan(vars.body) }
    },
    onSettled: () => { saving.current = false },
  })
  const pin = useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) => updateNote(apiClient.patch, companyId as string, lead.id, id, { pinned }),
    onSuccess: (_note, vars) => { setFailure(null); useUiStore.getState().showToast(vars.pinned ? 'Note pinned.' : 'Note unpinned.'); void refresh() },
    onError: (error) => { failed(error) },
  })
  const remove = useMutation({
    mutationFn: (id: string) => deleteNote(apiClient.delete, companyId as string, lead.id, id),
    onSuccess: (_r, id) => { if (editing?.id === id) setEditing(null); setFailure(null); useUiStore.getState().showToast('Note deleted.'); void refresh() },
    onError: (error) => { failed(error) },
  })
  const busy = add.isPending || edit.isPending || pin.isPending || remove.isPending

  const submit = () => {
    if (adding.current) return
    const checked = checkNoteBody(draft)
    if (!checked.ok) { setComposerError(checked.error); return }
    setComposerError(null)
    adding.current = true
    add.mutate(checked.body)
  }
  const saveEdit = (note: LeadNote) => {
    if (!editing || saving.current) return
    const checked = checkNoteBody(editing.text)
    if (!checked.ok) { setEditing({ ...editing, error: checked.error }); return }
    if (checked.body === note.body) { setEditing(null); return }
    saving.current = true
    edit.mutate({ id: note.id, body: checked.body })
  }

  const notes = mergeNotePages((query.data?.pages ?? []).map((p) => p.page))
  const { pinned, others } = splitPinned(notes)
  const lastPage = query.data?.pages.at(-1) ?? null

  const composerErrorId = `${ids}-composer-error`
  const editErrorId = `${ids}-edit-error`
  const renderNote = (note: LeadNote) => {
    const isEditing = editing?.id === note.id
    const mayRewrite = canRewriteNote(note, viewer)
    const context = noteContext(note)
    return (
      <li key={note.id} className="space-y-1 rounded-lg border border-line p-3 text-xs" data-note-id={note.id} data-pinned={note.pinned || undefined}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            <span className={note.author === null ? 'font-medium text-muted' : 'font-medium'} data-testid="note-author">{noteAuthorLabel(note)}</span>
            <span className="text-muted" data-testid="note-time"> · {when(note.created_at)}</span>
          </p>
          {!isEditing && (
            <div className="flex gap-1.5">
              {canPinNotes(viewer) && (
                <button type="button" className={smallButton} disabled={busy} aria-label={`${note.pinned ? 'Unpin' : 'Pin'} ${context}`}
                  onClick={() => { setFailure(null); pin.mutate({ id: note.id, pinned: !note.pinned }) }}>
                  {note.pinned ? 'Unpin' : 'Pin'}
                </button>
              )}
              {mayRewrite && (
                <>
                  <button type="button" className={smallButton} disabled={busy || editing !== null} aria-label={`Edit ${context}`}
                    onClick={() => { setFailure(null); setEditing({ id: note.id, text: note.body, error: null }) }}>Edit</button>
                  <button type="button" className={smallButton} disabled={busy} aria-label={`Delete ${context}`}
                    onClick={() => { setFailure(null); setDeleting(note) }}>Delete</button>
                </>
              )}
            </div>
          )}
        </div>
        {isEditing && editing ? (
          <form className="space-y-1.5" noValidate onSubmit={(e) => { e.preventDefault(); saveEdit(note) }} data-testid="note-editor">
            <textarea
              className={`${control} min-h-20`} aria-label="Note text" value={editing.text}
              aria-invalid={editing.error ? true : undefined} aria-describedby={editing.error ? editErrorId : undefined}
              onChange={(e) => setEditing({ ...editing, text: e.target.value, error: null })}
            />
            {editing.error && <p id={editErrorId} className="text-danger" data-error-for="note-edit">{editing.error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className={smallButton} disabled={edit.isPending} onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className={primaryButton} disabled={edit.isPending}>{edit.isPending ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        ) : (
          <p className="whitespace-pre-line break-words" data-testid="note-body">{note.body}</p>
        )}
      </li>
    )
  }

  let content: React.ReactNode
  if (query.isPending) {
    content = (
      <p role="status" className="text-xs text-muted" data-testid="notes-loading">
        {query.fetchStatus === 'paused' ? 'Waiting for a connection to load the notes…' : 'Loading the notes…'}
      </p>
    )
  } else if (query.isError && !query.data) {
    content = (
      <div className="space-y-2 text-xs" data-testid="notes-error">
        <p role="alert">The notes couldn't be loaded. {toApiError(query.error).detail}</p>
        <button type="button" className={smallButton} aria-label="Load the notes again" disabled={query.isFetching} onClick={() => void query.refetch()}>Try again</button>
      </div>
    )
  } else if (notes.length === 0) {
    content = <p className="text-xs text-muted" data-testid="notes-empty">No notes yet.</p>
  } else {
    const loadMoreFailed = query.isFetchNextPageError && !invalidPage
    content = (
      <div className="space-y-3">
        {pinned.length > 0 && (
          <div className="space-y-2 rounded-lg bg-ink/5 p-2" data-testid="pinned-notes" aria-label="Pinned notes" role="region">
            <h4 className="text-[11px] font-medium text-muted">Pinned</h4>
            <ul className="space-y-2">{pinned.map(renderNote)}</ul>
          </div>
        )}
        {others.length > 0 && <ul className="space-y-2" data-testid="notes-list">{others.map(renderNote)}</ul>}
        {query.hasNextPage && (
          <div className="flex items-center gap-2 text-xs">
            <button type="button" className={smallButton} disabled={query.isFetching} onClick={() => { if (!query.isFetching) void query.fetchNextPage() }}>
              {query.isFetchingNextPage ? 'Loading…' : 'Load more notes'}
            </button>
            {loadMoreFailed && <span role="alert" className="text-danger" data-testid="notes-more-error">More notes couldn't be loaded. {toApiError(query.error).detail}</span>}
          </div>
        )}
        {lastPage?.linkError && <p role="alert" className="text-xs text-danger" data-testid="notes-more-error">More notes couldn't be loaded. {lastPage.linkError}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="lead-notes">
      {canAddNotes(viewer) && (
        <form className="space-y-1.5" noValidate onSubmit={(e) => { e.preventDefault(); submit() }} data-testid="note-composer">
          <textarea
            className={`${control} min-h-16`} aria-label="New note" placeholder="Write a note for the team…" value={draft}
            aria-invalid={composerError ? true : undefined} aria-describedby={composerError ? composerErrorId : undefined}
            onChange={(e) => { setDraft(e.target.value); setComposerError(null) }}
          />
          {composerError && <p id={composerErrorId} className="text-xs text-danger" data-error-for="note-new">{composerError}</p>}
          <div className="flex items-center justify-end gap-2">
            {draft.trim().length > NOTE_MAX - 1000 && <span className="text-[11px] text-muted" data-testid="note-count">{draft.trim().length.toLocaleString('en-US')} / {NOTE_MAX.toLocaleString('en-US')}</span>}
            <button type="submit" className={primaryButton} disabled={add.isPending || draft.trim() === ''}>{add.isPending ? 'Adding…' : 'Add note'}</button>
          </div>
        </form>
      )}
      {failure && <p role="alert" className="text-xs text-danger" data-testid="notes-error-message">{failure.message}</p>}
      {orphan !== null && (
        <div className="space-y-1.5 rounded-lg border border-danger/40 p-3 text-xs" data-testid="note-orphan">
          <p>This note was deleted, so your changes weren't saved. Your text is below; copy it if you need it.</p>
          <textarea className={`${control} min-h-16`} aria-label="Unsaved note text" readOnly value={orphan} onFocus={(e) => e.currentTarget.select()} />
          <div className="flex justify-end gap-2">
            {canAddNotes(viewer) && (
              <button type="button" className={smallButton} onClick={() => { setDraft((d) => (d.trim() ? `${d}\n\n${orphan}` : orphan)); setOrphan(null) }}>Use as a new note</button>
            )}
            <button type="button" className={smallButton} onClick={() => setOrphan(null)}>Dismiss</button>
          </div>
        </div>
      )}
      {content}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => { if (!open) setDeleting(null) }}
        title="Delete note?"
        description={deleting ? `The ${noteContext(deleting)} will be removed from the lead.` : ''}
        confirmLabel="Delete"
        onConfirm={() => { if (deleting) { setFailure(null); remove.mutate(deleting.id) } }}
      />
    </div>
  )
}
