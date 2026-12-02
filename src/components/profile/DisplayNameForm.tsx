import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'

export function DisplayNameForm({ initial, saving, onSave }: { initial: string; saving: boolean; onSave: (name: string) => Promise<string | null> }) {
  const [name, setName] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(await onSave(name))
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <Field label="Display name" value={name} onChange={(e) => setName(e.target.value)} maxLength={41} error={error} hint="1–40 characters, shown in the header" className="flex-1" />
      <Button type="submit" loading={saving} disabled={name.trim() === initial} className="sm:mt-7">
        Save name
      </Button>
    </form>
  )
}
