function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
}

export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => !isEmpty(v))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/** Canonical cache/dedupe key: operation name + variables with sorted keys and empty values dropped. */
export function requestKey(opName: string, variables: Record<string, unknown> = {}): string {
  return `${opName}${stableStringify(variables)}`
}

export function compactVariables<T extends Record<string, unknown>>(variables: T): Partial<T> {
  return Object.fromEntries(Object.entries(variables).filter(([, v]) => !isEmpty(v))) as Partial<T>
}
