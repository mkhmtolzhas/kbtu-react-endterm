import { NavLink } from 'react-router'
import { cx } from '@/components/ui/cx'
import { NAV_ITEMS } from './navItems'


export function NavBar({ vertical = false, onNavigate }: { vertical?: boolean; onNavigate?: () => void }) {
  return (
    <ul className={cx('flex gap-1', vertical ? 'flex-col' : 'items-center')}>
      {NAV_ITEMS.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={'end' in item ? item.end : false}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                'block rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-subtle text-primary' : 'text-muted hover:bg-subtle hover:text-text',
              )
            }
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
