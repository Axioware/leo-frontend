/**
 * Ref callback for any `role="tablist"` strip: toggles `data-fade-l/r` (edge fades, see index.css)
 * and keeps the selected tab in view. Stable function, so it can be passed straight to `ref`.
 */
export function tabScrollRef(el: HTMLElement | null): (() => void) | void {
  if (!el) return
  const update = () => {
    const max = el.scrollWidth - el.clientWidth
    el.toggleAttribute('data-fade-l', el.scrollLeft > 2)
    el.toggleAttribute('data-fade-r', el.scrollLeft < max - 2)
  }
  const reveal = () => {
    const a = el.querySelector<HTMLElement>('[aria-selected="true"],[aria-pressed="true"]')
    if (!a) return
    const er = el.getBoundingClientRect()
    const ar = a.getBoundingClientRect()
    const pad = 28
    if (ar.left < er.left + pad) el.scrollLeft += ar.left - er.left - pad
    else if (ar.right > er.right - pad) el.scrollLeft += ar.right - er.right + pad
  }
  const refresh = () => { reveal(); update() }
  el.addEventListener('scroll', update, { passive: true })
  const ro = new ResizeObserver(refresh)
  ro.observe(el)
  const mo = new MutationObserver(refresh)
  mo.observe(el, { attributes: true, attributeFilter: ['aria-selected', 'aria-pressed'], childList: true, subtree: true })
  refresh()
  return () => { el.removeEventListener('scroll', update); ro.disconnect(); mo.disconnect() }
}
