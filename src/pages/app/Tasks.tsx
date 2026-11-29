import { useRef, useState } from 'react'
import { ALL_SECTIONS, SECTION_META, type SectionKey, type Task } from '../../data/models'
import Button from '../../components/ui/Button'
import Avatar from '../../components/Avatar'
import FileAttachment from '../../components/FileAttachment'
import { TeamWorkspaceSkeleton } from '../../components/Skeleton'
import { attachmentType, FileError, uploadFile } from '../../services/files'
import { useProfile } from '../../context/ProfileContext'
import { useStore } from '../../store/StoreContext'
import { createTask as createTaskAction, submitTask, updateTask } from '../../store/actions'
import { ME } from '../../store/db'
import { teamMembers, teamTasks } from '../../store/selectors'
import { PRIORITY_META, TASK_STATUS_META as STATUS_META } from '../../constants/status'

type Filter = 'all' | 'mine' | 'todo' | 'inprogress' | 'submitted' | 'completed' | 'overdue'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',        label: 'All Tasks' },
  { id: 'mine',       label: 'My Tasks' },
  { id: 'todo',       label: 'To Do' },
  { id: 'inprogress', label: 'In Progress' },
  { id: 'submitted',  label: 'Submitted' },
  { id: 'completed',  label: 'Completed' },
  { id: 'overdue',    label: 'Overdue' },
]

const SECTION_FILTERS: { id: 'all' | SectionKey; label: string }[] = [
  { id: 'all',      label: 'All' },
  { id: 'uiux',     label: 'UI/UX' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend',  label: 'Backend' },
  { id: 'ai',       label: 'AI' },
]

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Student task board. Following the proposal, tasks are created and assigned by the
 * Doctor / TA (see Supervisor Dashboard → team → Tasks). Students move their own tasks
 * to "In Progress" and upload a deliverable, which sends it to the supervisors for review.
 */
export default function Tasks() {
  const { openProfile } = useProfile()
  const { db, isLoading, team, me, isLeader, run } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [sectionFilter, setSectionFilter] = useState<'all' | SectionKey>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  // Team Leader create task state
  const [showCreate, setShowCreate] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskAssignee, setNewTaskAssignee] = useState('')
  const [newTaskSection, setNewTaskSection] = useState<SectionKey>('uiux')
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [newTaskDeadline, setNewTaskDeadline] = useState('')

  const tasks = team ? teamTasks(db, team.id) : []
  const members = team ? teamMembers(db, team.id) : []
  const selectedTask: Task | null = tasks.find(t => t.id === selectedId) ?? null
  const setSelectedTask = (t: Task | null) => { setSelectedId(t?.id ?? null); setNote('') }

  const handleCreateTask = () => {
    if (!team || !newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline) return
    const member = members.find(m => m.id === newTaskAssignee)
    if (!member) return

    run(createTaskAction, {
      teamId: team.id,
      title: newTaskTitle.trim(),
      description: newTaskDescription.trim(),
      assigneeId: member.id,
      assigneeName: member.name,
      section: newTaskSection,
      deadline: newTaskDeadline,
      priority: newTaskPriority,
      createdBy: me.name,
      createdByRole: 'Team Leader',
    })

    setNewTaskTitle('')
    setNewTaskDescription('')
    setNewTaskAssignee('')
    setNewTaskSection('uiux')
    setNewTaskDeadline('')
    setNewTaskPriority('medium')
    setShowCreate(false)
  }

  const filtered = tasks.filter(t => {
    if (sectionFilter !== 'all' && t.section !== sectionFilter) return false
    if (filter === 'mine') return t.assigneeId === ME
    if (filter === 'all') return true
    return t.status === filter
  })

  const counts: Record<Filter, number> = {
    all: tasks.length,
    mine: tasks.filter(t => t.assigneeId === ME).length,
    todo: tasks.filter(t => t.status === 'todo').length,
    inprogress: tasks.filter(t => t.status === 'inprogress').length,
    submitted: tasks.filter(t => t.status === 'submitted').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    overdue: tasks.filter(t => t.status === 'overdue').length,
  }

  const handleUpload = async (file: File | undefined) => {
    if (!file || !selectedTask || uploading) return
    const taskId = selectedTask.id
    setUploading(true)
    setUploadError(null)
    try {
      // Store the file first, so the submission references the real upload.
      const stored = await uploadFile(file)
      run(submitTask, taskId, {
        fileName: stored.name,
        fileSize: formatSize(stored.size),
        uploadedAt: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
        note: note.trim() || undefined,
        file: stored,
      }, me.name)
      setNote('')
    } catch (err) {
      setUploadError(err instanceof FileError ? err.message : 'The file could not be uploaded. Please try again.')
    } finally {
      setUploading(false)
    }
  }


  if (isLoading) return <TeamWorkspaceSkeleton />

  if (selectedTask) {
    const sm = STATUS_META[selectedTask.status]
    const pm = PRIORITY_META[selectedTask.priority]
    const sec = SECTION_META[selectedTask.section]
    const isMine = selectedTask.assigneeId === ME
    const submission = selectedTask.submission ?? null
    return (
      <div className="ig-page-content" style={{ maxWidth: 620 }}>
        <button onClick={() => setSelectedTask(null)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, marginBottom: 20, padding: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          Back to tasks
        </button>
        <div className="ig-card">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: sm.bg, color: sm.color }}>{sm.label}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: sec.bg, color: sec.color }}>{sec.label}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: 'var(--surface-alt)', color: pm.color }}>● {pm.label}</span>
          </div>
          <h2 className="font-display" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.3px' }}>{selectedTask.title}</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 20 }}>{selectedTask.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', marginBottom: 20 }}>
            {[
              { k: 'Assigned to', v: selectedTask.assigneeName },
              { k: 'Deadline', v: selectedTask.deadline },
              { k: 'Created', v: selectedTask.createdAt },
              { k: 'Assigned by', v: `${selectedTask.createdBy ?? '—'} (${selectedTask.createdByRole ?? '—'})` },
              { k: 'Section', v: sec.label },
              ...(selectedTask.updatedAt ? [{ k: 'Last updated', v: `${selectedTask.updatedAt} by ${selectedTask.updatedBy}` }] : []),
            ].map(({ k, v }) => (
              <div key={k}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 3 }}>{k}</div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{v}</div>
              </div>
            ))}
          </div>
          {selectedTask.updatedAt && (
            <div style={{ padding: '9px 12px', marginBottom: 16, borderRadius: 8, color: 'var(--brand-blue)', background: 'rgba(66,116,217,0.08)', border: '1px solid rgba(66,116,217,0.18)', fontSize: 12, fontWeight: 600 }}>
              This task was updated. Its status and submission history were preserved.
            </div>
          )}

          <div style={{ padding: '14px 16px', marginBottom: 20, borderRadius: 10, background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: submission ? 10 : 3 }}>Submitted Work</div>
            {submission ? (
              <div>
                <FileAttachment
                  file={submission.file}
                  name={submission.fileName}
                  size={`${submission.fileSize} · Uploaded ${submission.uploadedAt}`}
                  type={attachmentType({ name: submission.fileName, type: submission.file?.mime })}
                  style={{ marginTop: 0 }}
                />
                {submission.note && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 10, marginBottom: 0 }}>{submission.note}</p>}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No files have been uploaded for this task yet.</div>
            )}
          </div>
          {/* Student actions: only on their own task */}
          {isMine && selectedTask.status !== 'completed' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(selectedTask.status === 'todo' || selectedTask.status === 'overdue') && (
                <Button size="md" variant="secondary" onClick={() => run(updateTask, selectedTask.id, { status: 'inprogress', updatedBy: me.name })}>
                  Start working (In Progress)
                </Button>
              )}
              <div>
                <label className="ig-label">{selectedTask.status === 'submitted' ? 'Replace your deliverable' : 'Upload deliverable'}</label>
                <textarea className="ig-input" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Optional note for your Doctor / TA" style={{ resize: 'vertical', marginBottom: 8 }} />
                <input ref={fileInput} type="file" style={{ display: 'none' }} onChange={e => { handleUpload(e.target.files?.[0]); e.target.value = '' }} />
                <Button size="md" fullWidth disabled={uploading} onClick={() => fileInput.current?.click()}>
                  {uploading ? 'Uploading…' : selectedTask.status === 'submitted' ? 'Upload a new version' : 'Upload & submit for review'}
                </Button>
                {uploadError && <p style={{ fontSize: 12, color: 'var(--error)', marginTop: 6, marginBottom: 0 }}>{uploadError}</p>}
                <p style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6, marginBottom: 0 }}>
                  Your Doctor and TA are notified and mark the task completed after reviewing it.
                </p>
              </div>
            </div>
          )}
          {!isMine && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Only {selectedTask.assigneeName} can update this task.</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="ig-page-content">
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>Task Board</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{tasks.length} total · {counts.inprogress} in progress · {counts.overdue > 0 ? `${counts.overdue} overdue` : 'no overdue'}</p>
        </div>
        {isLeader && (
          <Button size="md" onClick={() => setShowCreate(v => !v)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            {showCreate ? 'Close' : 'Add Task'}
          </Button>
        )}
      </div>

      {/* Team Leader: Create Task Form */}
      {showCreate && isLeader && (
        <div className="ig-card" style={{ marginBottom: 20, border: '2px solid rgba(66,116,217,0.3)', background: 'var(--surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Assign New Task</div>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand-blue)', background: 'rgba(66,116,217,0.1)', padding: '2px 8px', borderRadius: 6 }}>Team Leader</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="ig-label">Task Title *</label>
              <input
                className="ig-input"
                value={newTaskTitle}
                onChange={e => setNewTaskTitle(e.target.value)}
                placeholder="e.g. Design Dashboard wireframes or Build Auth API"
              />
            </div>
            <div>
              <label className="ig-label">Task Description</label>
              <textarea
                className="ig-input"
                rows={2}
                value={newTaskDescription}
                onChange={e => setNewTaskDescription(e.target.value)}
                placeholder="Provide details or required deliverables…"
                style={{ resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label className="ig-label">Assign To Member *</label>
                <select
                  className="ig-input"
                  value={newTaskAssignee}
                  onChange={e => {
                    const id = e.target.value
                    setNewTaskAssignee(id)
                    const m = members.find(member => member.id === id)
                    if (m) setNewTaskSection(m.section)
                  }}
                >
                  <option value="">Select member…</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.section.toUpperCase()}) {m.id === ME ? '★ You' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ig-label">Section / Department *</label>
                <select className="ig-input" value={newTaskSection} onChange={e => setNewTaskSection(e.target.value as SectionKey)}>
                  {ALL_SECTIONS.map(sec => (
                    <option key={sec} value={sec}>{SECTION_META[sec].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ig-label">Priority</label>
                <select className="ig-input" value={newTaskPriority} onChange={e => setNewTaskPriority(e.target.value as 'low' | 'medium' | 'high')}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="ig-label">Deadline *</label>
                <input
                  type="date"
                  className="ig-input"
                  value={newTaskDeadline}
                  onChange={e => setNewTaskDeadline(e.target.value)}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <Button variant="secondary" size="md" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button
                size="md"
                disabled={!newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline}
                onClick={handleCreateTask}
              >
                Create & Assign
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {FILTERS.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{
            padding: '6px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: filter === f.id ? 700 : 500,
            background: filter === f.id ? 'var(--brand-blue)' : 'var(--surface-alt)',
            color: filter === f.id ? '#fff' : 'var(--text-secondary)',
            border: 'none', cursor: 'pointer', transition: 'all 150ms ease',
          }}>
            {f.label} {counts[f.id] > 0 && <span style={{ opacity: 0.7 }}>({counts[f.id]})</span>}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {SECTION_FILTERS.map(f => {
          const meta = f.id !== 'all' ? SECTION_META[f.id] : null
          const active = sectionFilter === f.id
          return (
            <button key={f.id} onClick={() => setSectionFilter(f.id)} style={{
              padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: active ? 700 : 500,
              background: active && meta ? meta.bg : 'var(--surface-alt)',
              color: active && meta ? meta.color : 'var(--text-muted)',
              border: `1.5px solid ${active && meta ? meta.color : 'var(--border)'}`,
              cursor: 'pointer', transition: 'all 150ms ease',
            }}>
              {f.label}
            </button>
          )
        })}
      </div>


      {/* Task list */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No tasks here</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>
            {tasks.length === 0
              ? isLeader
                ? 'No tasks assigned yet. As Team Leader, you can create and assign tasks to your team.'
                : 'Your supervisors or Team Leader have not assigned tasks yet.'
              : 'No tasks match this filter.'}
          </div>
          {tasks.length === 0 && isLeader && !showCreate && (
            <div style={{ marginTop: 14 }}>
              <Button size="sm" onClick={() => setShowCreate(true)}>Create First Task</Button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(task => {
            const sm = STATUS_META[task.status]
            const pm = PRIORITY_META[task.priority]
            const sec = SECTION_META[task.section]
            const assignee = members.find(m => m.id === task.assigneeId)
            return (
              <div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                style={{
                  display: 'flex', gap: 14, alignItems: 'flex-start',
                  padding: '14px 16px', background: 'var(--surface)', borderRadius: 10,
                  border: `1.5px solid ${task.status === 'overdue' ? 'rgba(220,38,38,0.2)' : 'var(--border-subtle)'}`,
                  cursor: 'pointer', transition: 'all 150ms ease',
                  boxShadow: 'var(--shadow-sm)',
                }}
                className="ig-task-card"
              >
                <div style={{ flexShrink: 0, marginTop: 2 }} onClick={e => { if (assignee) { e.stopPropagation(); openProfile({ kind: 'member', id: assignee.id }) } }}>
                  {assignee ? <Avatar initials={assignee.avatar} photoUrl={assignee.id === ME ? me.photoUrl : assignee.photoUrl} size={30} color={sec.color} bg={sec.bg} /> : <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--surface-alt)' }} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{task.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8, lineHeight: 1.5 }}>{task.description.length > 80 ? `${task.description.slice(0, 80)}…` : task.description}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: sm.bg, color: sm.color }}>{sm.label}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: sec.bg, color: sec.color }}>{sec.label}</span>
                    <span style={{ fontSize: 10.5, color: pm.color, fontWeight: 600 }}>● {pm.label}</span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Due {task.deadline}</span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>→ {task.assigneeName}</span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Assigned by {task.createdBy ?? task.createdByRole}</span>
                    {task.updatedAt && <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--brand-blue)' }}>Updated</span>}
                  </div>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 4 }}>
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
