import { Select } from '@/components/ui/Select'
import { CATALOG_SORTS, SORT_LABELS, type CatalogSort } from '@/types'

const options = CATALOG_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))

export function SortSelect({ value, onChange }: { value: CatalogSort; onChange: (sort: CatalogSort) => void }) {
  return <Select label="Sort by" options={options} value={value} onChange={(e) => onChange(e.target.value as CatalogSort)} className="w-44" />
}
