import { useCallback, useState } from 'react'
import { draftStorage } from '@/services/storage/draftStorage'

/** Form state that survives reloads and re-login within the session; cleared on save or discard. */
export function useFormDraft<T extends object>(form: string, id: string, initial: T) {
  const [values, setValuesState] = useState<T>(() => ({ ...initial, ...(draftStorage.read<T>(form, id) ?? {}) }))
  const [hasDraft, setHasDraft] = useState(() => draftStorage.read<T>(form, id) !== null)

  const setValues = useCallback(
    (update: (current: T) => T) => {
      setValuesState((current) => {
        const next = update(current)
        draftStorage.write(form, id, next)
        return next
      })
      setHasDraft(true)
    },
    [form, id],
  )

  const clearDraft = useCallback(() => {
    draftStorage.clear(form, id)
    setHasDraft(false)
  }, [form, id])

  return { values, setValues, clearDraft, hasDraft }
}
