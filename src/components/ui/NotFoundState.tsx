import { ButtonLink } from './Button'

export function NotFoundState({ title = 'Not found', message, backTo = '/catalog', backLabel = 'Back to catalog' }: { title?: string; message?: string; backTo?: string; backLabel?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="font-display text-6xl text-primary">404</p>
      <h1 className="text-2xl">{title}</h1>
      {message && <p className="max-w-md text-muted">{message}</p>}
      <ButtonLink to={backTo} variant="primary">
        {backLabel}
      </ButtonLink>
    </div>
  )
}
