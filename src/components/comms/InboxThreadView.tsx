import { useMemo, useState } from 'react'
import { Info } from 'lucide-react'
import { MessageComposer } from '@/components/comms/MessageComposer'
import { MessageList, allVisible, type EventVisibility } from '@/components/comms/MessageList'
import { ConversationTypeMenu, ParticipantMenu, TeamNotesSwitch } from '@/components/comms/ThreadToolbar'
import { ThreadHeader } from '@/components/comms/ThreadHeader'
import { inboxTemplates } from '@/mocks/comms/templates'
import { commsUsers, CURRENT_COMMS_USER } from '@/mocks/comms/lines'
import { useCommsStore } from '@/stores/comms.store'
import type { Thread } from '@/types/comms'

const blankDraft = { channel: 'text' as const, text: '', subject: '' }

export function InboxThreadView({ thread, onBack }: { thread: Thread; onBack?: () => void }) {
  const events = useCommsStore((s) => s.events[thread.id])
  const draft = useCommsStore((s) => s.drafts[thread.id]) ?? blankDraft
  const { setDraft, sendMessage, retryMessage, setLine, startCall } = useCommsStore.getState()
  const [visibility, setVisibility] = useState<EventVisibility>(allVisible)
  const [participant, setParticipant] = useState('everyone')
  const [notes, setNotes] = useState(false)

  const handledBy = useMemo(() => {
    if (participant === 'everyone') return null
    if (participant.startsWith('user:')) return new Set([participant.slice(5)])
    return new Set(commsUsers.filter((u) => u.role === participant.slice(5)).map((u) => u.id))
  }, [participant])

  const context = { repFirstName: commsUsers.find((u) => u.id === CURRENT_COMMS_USER)?.name.split(' ')[0], buyer: { name: thread.contactName, company: '', street: '', city: '', county: '', state: '' } }
  return (
    <section aria-label={`Conversation with ${thread.contactName}`} className="flex h-full min-h-0 flex-1 flex-col">
      <ThreadHeader thread={thread} onBack={onBack} />
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2">
        <ConversationTypeMenu value={visibility} onChange={setVisibility} />
        <ParticipantMenu value={participant} onChange={setParticipant} />
        <TeamNotesSwitch checked={notes} onChange={setNotes} />
      </div>
      <p className="flex items-center gap-2 bg-ink/5 px-4 py-1.5 text-[11px] text-muted"><Info className="size-3 shrink-0" aria-hidden />Faded messages were handled by another teammate, pick a name above to read their thread in full.</p>
      <MessageList events={events ?? []} contactName={thread.contactName} visibility={visibility} showNotes={notes} handledBy={handledBy} onRetry={(id) => retryMessage(thread.id, id)} />
      <MessageComposer
        contactName={thread.contactName} phone={thread.phone} email={thread.email} lineId={thread.lineId} onLineChange={(l) => setLine(thread.id, l)} draft={draft}
        onDraft={(p) => setDraft(thread.id, p)} onSend={(m) => sendMessage(thread.id, m)} context={context} templates={inboxTemplates}
        onCall={() => startCall({ name: thread.isSaved ? thread.contactName : null, phone: thread.phone, lineId: thread.lineId, threadId: thread.id, leadId: thread.leadId, byDialer: false })}
      />
    </section>
  )
}
