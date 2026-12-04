import { Avatar } from '@/components/crm/Avatar'

/** User message: right-aligned blue pill with an initials avatar. */
export function ChatBubble({ text }: { text: string }) {
  return (
    <div className="flex items-end justify-end gap-2 py-2">
      <p className="max-w-[75%] rounded-2xl rounded-br-md bg-brand-strong px-3.5 py-2 text-[13px] whitespace-pre-wrap text-white">{text}</p>
      <Avatar id="alex" size={24} />
    </div>
  )
}
