export const inputClass =
  'w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder:text-muted/80 focus:border-primary focus:outline-none focus-visible:outline-2 aria-[invalid=true]:border-danger'

export function describedBy(id: string, hint: unknown, error: unknown) {
  return [error ? `${id}-error` : null, hint && !error ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined
}
