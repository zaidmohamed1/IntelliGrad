import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { STORAGE_KEYS } from '../context/storageKeys'
import { usePersistentState } from '../hooks/usePersistentState'
import { DEMO_DOCTOR_ID, DEMO_TA_ID } from '../data/seed'
import type { LifecycleStage, Membership, NotificationAudience, ProjectIdea, SectionKey, Student, Team } from '../data/models'
import { ME, DB_VERSION, createSeedDb, type DB } from './db'
import * as A from './actions'
import { myTeam, teamStage } from './selectors'
import { useSimulatedBackend } from './simulator'

type Action<Args extends unknown[]> = (db: DB, ...args: Args) => DB

interface StoreValue {
  db: DB
  /** Apply any action from actions.ts: `run(A.markRead, id)`. */
  run: <Args extends unknown[]>(action: Action<Args>, ...args: Args) => void
  createTeam: (input: A.CreateTeamInput) => string
  requestToJoin: (teamId: string, section: SectionKey) => void

  // Who is signed in
  me: Student
  audience: NotificationAudience
  isSupervisor: boolean
  /** The seeded Doctor/TA account this supervisor plays (d1 / t1). */
  supervisorId?: string

  // Student's team state (derived from the db)
  membership: Membership
  team?: Team
  hasTeam: boolean
  isLeader: boolean
  stage?: LifecycleStage
  projectIdea: ProjectIdea | null
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { formData } = useAuth()
  // The key includes DB_VERSION, so data saved by an older version is simply ignored.
  const [db, setDb] = usePersistentState<DB>(`${STORAGE_KEYS.db}:v${DB_VERSION}`, createSeedDb)
  const dbRef = useRef(db)
  dbRef.current = db

  useSimulatedBackend(db, setDb)

  const value = useMemo<StoreValue>(() => {
    const role = formData.role ?? 'student'
    const isSupervisor = role === 'doctor' || role === 'ta'
    const me: Student = {
      id: ME,
      name: formData.fullName || 'Student',
      avatar: formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ME',
      section: 'uiux',
      projectRole: '',
      online: true,
      studentId: formData.studentId,
      email: formData.email,
      department: formData.department,
      skills: formData.skills,
      ...db.students.find(st => st.id === ME),
    }
    const team = isSupervisor ? undefined : myTeam(db)
    const run = <Args extends unknown[]>(action: Action<Args>, ...args: Args) => setDb(current => action(current, ...args))
    return {
      db,
      run,
      createTeam: input => {
        const result = A.createTeam(dbRef.current, me, input)
        setDb(result.db)
        return result.teamId
      },
      requestToJoin: (teamId, section) => run(A.requestToJoin, me, teamId, section),
      me,
      audience: isSupervisor ? (role as 'doctor' | 'ta') : 'student',
      isSupervisor,
      supervisorId: role === 'doctor' ? DEMO_DOCTOR_ID : role === 'ta' ? DEMO_TA_ID : undefined,
      membership: db.membership,
      team,
      hasTeam: !!team,
      isLeader: !!team && team.leaderId === ME,
      stage: team ? teamStage(db, team.id) : undefined,
      projectIdea: team ? db.ideas[team.id] ?? null : null,
    }
  }, [db, formData, setDb])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
