/**
 * One-time rename of "Acquisitions" → "Sales" and "Dispositions/Dispo" → "Operations" in data this
 * browser saved before the rename (team roles, notification tabs, …). Must be imported before any store.
 */
const FLAG = 'atlas.rename.v1'
const rules: [RegExp, string][] = [
  [/\bAcquisitions?\b/g, 'Sales'], [/\bDispositions?\b/g, 'Operations'], [/\b(Dispo|DISPO)\b/g, 'Operations'], [/\bAcq\b/g, 'Sales'],
]

try {
  if (!localStorage.getItem(FLAG)) {
    for (const key of Object.keys(localStorage)) {
      if (!/^atlas\.|-store$|^board-prefs$/.test(key)) continue
      const before = localStorage.getItem(key) ?? ''
      const after = rules.reduce((s, [from, to]) => s.replace(from, to), before)
      if (after !== before) localStorage.setItem(key, after)
    }
    localStorage.setItem(FLAG, '1')
  }
} catch { /* storage unavailable: nothing saved, nothing to migrate */ }

export {}
