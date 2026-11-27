// Live updates (hearts counting up, notes appearing) came from Supabase Realtime.
// The garden now runs on Neon without them: the site works the same, pages just refresh their
// notes when you open them. startLive and useLiveNotes stay so the rest of the code does not change.
import { useEffect } from 'react'
import type { CategoryId } from './types'

type NewNote = { id: string; category: CategoryId }
const newNoteListeners = new Set<(n: NewNote) => void>()

export function startLive() {}

export function useLiveNotes(listener: (n: NewNote) => void) {
  useEffect(() => {
    newNoteListeners.add(listener)
    return () => {
      newNoteListeners.delete(listener)
    }
  }, [listener])
}
