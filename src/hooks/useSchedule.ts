import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { groupByLocalDay, parseScheduleParams, toScheduleParams, weekWindow, type ScheduleQuery } from '@/features/schedule/week'
import { scheduleService } from '@/services/anilist/scheduleService'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'

export function useScheduleParams() {
  const [params, setParams] = useSearchParams()
  const raw = params.toString()
  const query = useMemo(() => parseScheduleParams(new URLSearchParams(raw)), [raw])
  const setQuery = useCallback((patch: Partial<ScheduleQuery>) => setParams((current) => toScheduleParams({ ...parseScheduleParams(current), ...patch })), [setParams])
  return { query, setQuery }
}

/** Episodes airing in one local Mon–Sun week, grouped by local day. */
export function useWeeklySchedule(weekOffset: number) {
  const [now] = useState(() => new Date())
  const window = useMemo(() => weekWindow(weekOffset, now), [weekOffset, now])
  const fetcher = useCallback((signal: AbortSignal) => scheduleService.getWeek(window.from, window.to, signal), [window])
  const state = useQuery(`AiringWindow:${window.from}`, fetcher, { keepPrevious: true })
  useRefetchOnReconnect(state.refetch)
  const byDay = useMemo(() => (state.data ? groupByLocalDay(state.data) : null), [state.data])
  return { ...state, window, byDay }
}
