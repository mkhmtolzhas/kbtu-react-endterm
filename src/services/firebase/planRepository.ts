import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore'
import type { CatchUpSettings, PlanResult, SavedPlan } from '@/types/personal'
import { getFirebase } from './app'
import { addActivity } from './activityRepository'
import { toDate } from './converters'

const STORED_DAYS = 120

/** users/{uid}/plans/current — data-model.md → CatchUpPlan. */
export async function getPlan(uid: string): Promise<SavedPlan | null> {
  const { db } = getFirebase()
  const snap = await getDoc(doc(db, 'users', uid, 'plans', 'current'))
  if (!snap.exists()) return null
  const data = snap.data({ serverTimestamps: 'estimate' })
  return {
    settings: data.settings as CatchUpSettings,
    result: data.result as PlanResult,
    startDate: String(data.startDate),
    generatedAt: toDate(data.generatedAt),
    savedAt: toDate(data.savedAt),
  }
}

/** Saves settings + the computed plan; an explicit save is also recorded as activity. */
export async function savePlan(uid: string, plan: { settings: CatchUpSettings; result: PlanResult; startDate: string }, { recordActivity }: { recordActivity: boolean }): Promise<void> {
  const { db } = getFirebase()
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', uid, 'plans', 'current'), {
    settings: plan.settings,
    result: { ...plan.result, days: plan.result.days.slice(0, STORED_DAYS) },
    startDate: plan.startDate,
    generatedAt: serverTimestamp(),
    savedAt: serverTimestamp(),
  })
  if (recordActivity) {
    addActivity(batch, db, uid, [{ type: 'planSaved', animeId: null, title: null, details: { to: plan.result.caughtUpOn ?? plan.result.kind } }])
  }
  await batch.commit()
}
