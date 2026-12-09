/** Vrai quand l'utilisateur est en train de saisir (champ de formulaire actif). */
export function isTyping(doc: Document = document): boolean {
  const el = doc.activeElement as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}
