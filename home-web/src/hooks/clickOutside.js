import {useEffect, useRef} from 'react'

export function useClickOutside(handler, refs) {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => {
    const listener = (event) => {
      const inside = refs.some(r => r.current && r.current.contains(event.target))
      if (inside) return
      handlerRef.current(event)
    }

    document.addEventListener("mousedown", listener)
    document.addEventListener("touchstart", listener)

    return () => {
      document.removeEventListener("mousedown", listener)
      document.removeEventListener("touchstart", listener)
    }
  }, [])
}