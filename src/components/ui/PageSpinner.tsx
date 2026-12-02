import { Spinner } from './Spinner'

export function PageSpinner({ label = 'Loading page' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner label={label} className="[&>span:first-child]:size-7" />
    </div>
  )
}
