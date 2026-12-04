export function TypingIndicator() {
  return (
    <div role="status" aria-label="Atlas is typing" className="flex items-center gap-1 px-1 py-2">
      {[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-muted motion-safe:animate-bounce" style={{ animationDelay: `${i * 120}ms` }} />)}
    </div>
  )
}
