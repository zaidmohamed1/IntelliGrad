import type { AppView } from '../routes/paths'
import type { DB } from './db'
import { getSupervisor, teamStage } from './selectors'

export interface NextStep {
  status: string
  action?: { label: string; view: AppView }
}

/** What the student's team should do next, in proposal order. One place, used by every page. */
export function nextStep(db: DB, teamId: string, isLeader: boolean): NextStep {
  const team = db.teams.find(t => t.id === teamId)
  if (!team) return { status: '' }
  const stage = teamStage(db, teamId)
  const idea = db.ideas[teamId]
  const ideaAction = isLeader ? { label: idea ? 'Edit & resubmit idea' : 'Submit project idea', view: 'project-idea' as const } : undefined

  if (stage === 'forming') {
    return {
      status: `Share Team ID ${team.id}. ${team.memberIds.length} member${team.memberIds.length === 1 ? '' : 's'} so far.`,
      action: isLeader ? { label: 'Submit project idea', view: 'project-idea' } : undefined,
    }
  }

  if (stage === 'idea') {
    if (!idea || idea.status === 'draft') return { status: isLeader ? 'Write the idea and run the AI duplicate check.' : 'Waiting for the leader to submit the idea.', action: isLeader ? { label: idea ? 'Continue draft' : 'Submit project idea', view: 'project-idea' } : undefined }
    if (idea.status === 'analyzing') return { status: 'AI is checking the idea against previous projects…' }
    if (idea.status === 'rejected') return { status: 'AI rejected the idea as a duplicate of a previous project.', action: ideaAction }
    if (idea.status === 'needs_revision') return { status: 'AI asked for changes before the idea can go to a supervisor.', action: ideaAction }
  }

  if (stage === 'supervision') {
    const pending = db.supervisorRequests.filter(r => r.teamId === teamId && r.status === 'pending')
    const doctorPending = pending.find(r => getSupervisor(db, r.supervisorId)?.type === 'doctor')
    if (doctorPending) return { status: `Waiting for ${getSupervisor(db, doctorPending.supervisorId)?.name} to approve the idea.` }
    return {
      status: isLeader ? 'Idea passed the AI check. Ask a Doctor (and a TA) to supervise it.' : 'Waiting for the leader to request supervisors.',
      action: isLeader ? { label: 'Request supervisors', view: 'find-supervisors' } : undefined,
    }
  }

  const doctor = getSupervisor(db, team.doctorId)?.name
  const ta = getSupervisor(db, team.taId)?.name
  return {
    status: `Supervised by ${doctor ?? '—'}${ta ? ` & ${ta}` : ' (no TA yet)'}.`,
    action: { label: 'Open tasks', view: 'tasks' },
  }
}
