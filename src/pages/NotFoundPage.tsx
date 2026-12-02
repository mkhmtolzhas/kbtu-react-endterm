import { NotFoundState } from '@/components/ui/NotFoundState'

export default function NotFoundPage() {
  return <NotFoundState title="Page not found" message="This route doesn’t exist. Try the catalog or this week’s schedule." backTo="/" backLabel="Go home" />
}
