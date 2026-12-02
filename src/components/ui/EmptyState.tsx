import type { ReactNode } from 'react'
import { cx } from './cx'

export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-10 text-center', className)}>
      <h2 className="text-lg">{title}</h2>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  )
}
