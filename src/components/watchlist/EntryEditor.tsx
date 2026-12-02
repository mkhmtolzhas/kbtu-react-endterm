import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, TextArea } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { maxWatchable, type EpisodeInfo } from '@/features/watchlist/transitions'
import { validateEntryForm, type EntryFormValues } from '@/features/watchlist/validation'
import { useFormDraft } from '@/hooks/useFormDraft'
import { useWatchlist } from '@/hooks/useWatchlist'
import { WATCH_STATUSES, WATCH_STATUS_LABELS, type WatchlistEntry } from '@/types'

const scoreOptions = Array.from({ length: 10 }, (_, i) => ({ value: String(10 - i), label: `${10 - i} / 10` }))
const statusOptions = WATCH_STATUSES.map((s) => ({ value: s, label: WATCH_STATUS_LABELS[s] }))

export function EntryEditor({ entry, info, onClose }: { entry: WatchlistEntry; info: EpisodeInfo; onClose: () => void }) {
  const { save } = useWatchlist()
  const max = maxWatchable(info)
  const initial: EntryFormValues = { status: entry.status, watched: String(entry.watched), score: entry.score === null ? '' : String(entry.score), notes: entry.notes }
  const { values, setValues, clearDraft, hasDraft } = useFormDraft('entry', String(entry.animeId), initial)
  const [errors, setErrors] = useState<Partial<Record<keyof EntryFormValues, string>>>({})
  const [saving, setSaving] = useState(false)

  const set = (field: keyof EntryFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setValues((v) => ({ ...v, [field]: value }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const result = validateEntryForm(values, max)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setSaving(true)
    const ok = await save(entry.animeId, result.value, info)
    setSaving(false)
    if (ok) {
      clearDraft()
      onClose()
    }
  }

  const discard = () => {
    clearDraft()
    onClose()
  }

  const availableHint = info.status === 'FINISHED' ? `${max} episodes in total` : max >= 5000 ? 'Episode count unknown' : `${max} episode${max === 1 ? '' : 's'} aired so far`

  return (
    <Dialog open onClose={onClose} title={`Edit “${entry.snapshot.title}”`} description={hasDraft ? 'Restored your unsaved changes.' : undefined}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Select label="Status" options={statusOptions} value={values.status} onChange={set('status')} error={errors.status} />
          <Select label="Score" placeholder="No score" options={scoreOptions} value={values.score} onChange={set('score')} error={errors.score} />
        </div>
        <Field label="Episodes watched" type="number" inputMode="numeric" min={0} max={max} value={values.watched} onChange={set('watched')} error={errors.watched} hint={availableHint} />
        <TextArea label="Notes" maxLength={1000} value={values.notes} onChange={set('notes')} error={errors.notes} hint={`${values.notes.length}/1000`} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={discard} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
