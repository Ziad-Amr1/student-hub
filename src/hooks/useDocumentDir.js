import { useEffect, useState } from 'react'

/**
 * Tracks the active document text direction ('ltr' | 'rtl') reactively
 * by observing <html dir="..."> mutations. Safe in non-DOM test environments.
 */
export function useDocumentDir() {
  const [dir, setDir] = useState(() => {
    if (typeof document === 'undefined') return 'ltr'
    return document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
  })

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    const readDir = () => (root.dir === 'rtl' ? 'rtl' : 'ltr')

    setDir(readDir())

    if (typeof MutationObserver === 'undefined') return undefined
    const observer = new MutationObserver(() => {
      setDir(readDir())
    })
    observer.observe(root, { attributes: true, attributeFilter: ['dir'] })
    return () => observer.disconnect()
  }, [])

  return dir
}
