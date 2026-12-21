import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CheckCircle2, Circle, FileText, ListTodo, Plus, Sparkles, Trash2, Users, X } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { useAuth } from '../context/useAuth'

const statuses = ['todo', 'in_progress', 'done']

function TaskStatus({ value }) {
  return <span className={`status-pill align-items-center text-capitalize text-nowrap rounded-pill status-pill-${value || 'todo'}`}>{(value || 'todo').replace('_', ' ')}</span>
}

export default function ProjectPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [role, setRole] = useState('')
  const [tasks, setTasks] = useState([])
  const [notes, setNotes] = useState([])
  const [members, setMembers] = useState([])
  const [activeTab, setActiveTab] = useState('tasks')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '' })
  const [projectForm, setProjectForm] = useState({ name: '', description: '' })
  const [noteContent, setNoteContent] = useState('')
  const [memberForm, setMemberForm] = useState({ email: '', role: 'member' })
  const [saving, setSaving] = useState(false)
  const [expandedTaskId, setExpandedTaskId] = useState('')
  const [subtasksByTask, setSubtasksByTask] = useState({})
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [subtaskLoadingTaskId, setSubtaskLoadingTaskId] = useState('')
  const [subtaskSaving, setSubtaskSaving] = useState(false)
  const [generatingTaskId, setGeneratingTaskId] = useState('')
  const [updatingSubtaskId, setUpdatingSubtaskId] = useState('')

  const loadProject = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [projectResponse, taskResponse, noteResponse, memberResponse, projectsResponse] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/tasks/${projectId}`),
        api.get(`/notes/${projectId}`),
        api.get(`/projects/${projectId}/members`),
        api.get('/projects'),
      ])
      setProject(projectResponse.data.data)
      setTasks(taskResponse.data.data || [])
      setNotes(noteResponse.data.data || [])
      setMembers(memberResponse.data.data || [])
      setRole(projectsResponse.data.data.find((item) => item.project._id === projectId)?.role || '')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => { loadProject() }, [loadProject])

  const canManage = role === 'admin'
  const completed = tasks.filter((task) => task.status === 'done').length
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0

  function showSuccess(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function createTask(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { title: taskForm.title, description: taskForm.description }
      if (taskForm.assignedTo) payload.assignedTo = taskForm.assignedTo
      const response = await api.post(`/tasks/${projectId}`, payload)
      setTasks((current) => [response.data.data, ...current])
      setTaskForm({ title: '', description: '', assignedTo: '' })
      setShowTaskForm(false)
      showSuccess('Task added to the project.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function updateTaskStatus(task, status) {
    if (task.status === status || !canManage) return
    try {
      const response = await api.put(`/tasks/${projectId}/${task._id}`, { status })
      setTasks((current) => current.map((item) => item._id === task._id ? response.data.data : item))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function deleteTask(taskId) {
    if (!window.confirm('Delete this task? This cannot be undone.')) return
    try {
      await api.delete(`/tasks/${projectId}/${taskId}`)
      setTasks((current) => current.filter((task) => task._id !== taskId))
      showSuccess('Task deleted.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function toggleSubtasks(task) {
    if (expandedTaskId === task._id) {
      setExpandedTaskId('')
      setSubtaskTitle('')
      return
    }

    setExpandedTaskId(task._id)
    setSubtaskTitle('')
    if (Object.prototype.hasOwnProperty.call(subtasksByTask, task._id)) return

    setSubtaskLoadingTaskId(task._id)
    setError('')
    try {
      const response = await api.get(`/tasks/${projectId}/${task._id}/subtasks`)
      setSubtasksByTask((current) => ({ ...current, [task._id]: response.data.data || [] }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubtaskLoadingTaskId('')
    }
  }

  async function createSubtask(event, task) {
    event.preventDefault()
    setSubtaskSaving(true)
    setError('')
    try {
      const response = await api.post(`/tasks/${projectId}/${task._id}/subtasks`, { title: subtaskTitle })
      setSubtasksByTask((current) => ({
        ...current,
        [task._id]: [...(current[task._id] || []), response.data.data],
      }))
      setSubtaskTitle('')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubtaskSaving(false)
    }
  }

  async function generateSubtasks(task) {
    setGeneratingTaskId(task._id)
    setError('')
    try {
      const response = await api.post(`/tasks/${projectId}/${task._id}/ai-subtasks`)
      setSubtasksByTask((current) => ({
        ...current,
        [task._id]: [...(current[task._id] || []), ...(response.data.data || [])],
      }))
      showSuccess('AI subtasks generated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setGeneratingTaskId('')
    }
  }

  async function updateSubtask(taskId, subtask, updates) {
    setUpdatingSubtaskId(subtask._id)
    setError('')
    try {
      const response = await api.put(`/tasks/${projectId}/${taskId}/${subtask._id}`, updates)
      setSubtasksByTask((current) => ({
        ...current,
        [taskId]: current[taskId].map((item) => item._id === subtask._id ? response.data.data : item),
      }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUpdatingSubtaskId('')
    }
  }

  async function deleteSubtask(taskId, subtaskId) {
    setError('')
    try {
      await api.delete(`/tasks/${projectId}/${taskId}/${subtaskId}`)
      setSubtasksByTask((current) => ({
        ...current,
        [taskId]: current[taskId].filter((item) => item._id !== subtaskId),
      }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function saveProject(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.put(`/projects/${projectId}`, projectForm)
      setProject(response.data.data)
      setShowProjectForm(false)
      showSuccess('Project details updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject() {
    if (!window.confirm('Delete this project and its membership records? The backend may leave existing tasks and notes behind. This cannot be undone.')) return
    try {
      await api.delete(`/projects/${projectId}`)
      navigate('/')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function createNote(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.post(`/notes/${projectId}`, { content: noteContent })
      setNotes((current) => [response.data.data, ...current])
      setNoteContent('')
      setShowNoteForm(false)
      showSuccess('Note added.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function saveNote(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.put(`/notes/${projectId}/${editingNote._id}`, { content: editingNote.content })
      setNotes((current) => current.map((note) => note._id === editingNote._id ? response.data.data : note))
      setEditingNote(null)
      showSuccess('Note updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteNote(noteId) {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    try {
      await api.delete(`/notes/${projectId}/${noteId}`)
      setNotes((current) => current.filter((note) => note._id !== noteId))
      showSuccess('Note deleted.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function addMember(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post(`/projects/${projectId}/members`, memberForm)
      setShowMemberForm(false)
      setMemberForm({ email: '', role: 'member' })
      await loadProject()
      showSuccess('Team member added.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function updateMemberRole(member, newrole) {
    try {
      await api.put(`/projects/${projectId}/members/${member.user?._id || member.user}`, { newrole })
      setMembers((current) => current.map((item) => item._id === member._id ? { ...item, role: newrole } : item))
      showSuccess('Member role updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function removeMember(member) {
    if (!window.confirm('Remove this member from the project?')) return
    try {
      await api.delete(`/projects/${projectId}/members/${member.user?._id || member.user}`)
      setMembers((current) => current.filter((item) => item._id !== member._id))
      showSuccess('Member removed.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const memberOptions = useMemo(() => members.map((member) => ({
    id: member.user?._id || member.user,
    role: member.role,
  })).filter((member) => member.id), [members])

  if (loading) return <div className="loading-panel d-flex align-items-center justify-content-center project-loading"><span className="spinner rounded-circle" /> Loading project...</div>

  return (
    <>
      <div className="project-back"><Link to="/"><ArrowLeft size={16} /> All projects</Link></div>
      {error && <div className="alert d-flex align-items-start gap-2 mb-0 alert-error dashboard-alert" role="alert">{error}</div>}
      {notice && <div className="workspace-toast position-fixed d-flex align-items-center gap-2"><CheckCircle2 size={18} />{notice}</div>}
      {!project ? <div className="empty-state d-grid text-center"><h3>Project could not be loaded</h3><p>Check that you have access and try again.</p><button className="btn d-inline-flex align-items-center justify-content-center btn-secondary" onClick={loadProject}>Try again</button></div> : <>
        <section className="project-hero d-flex justify-content-between">
          <div className="project-hero-main">
            <span className="eyebrow">PROJECT WORKSPACE</span>
            <h1>{project.name}</h1>
            <p>{project.description || 'No project description has been added.'}</p>
            <div className="project-hero-meta"><span className="role-pill d-inline-flex align-items-center text-capitalize rounded-pill role-admin">{role || 'member'}</span><span><Users size={15} /> {members.length} {members.length === 1 ? 'member' : 'members'}</span></div>
          </div>
          <div className="project-progress-card flex-shrink-0"><div className="progress-label d-flex align-items-center justify-content-between"><span>Overall progress</span><strong>{progress}%</strong></div><div className="progress-track overflow-hidden progress progress-large"><span className="progress-bar" style={{ width: `${progress}%` }} /></div><small>{completed} of {tasks.length} tasks completed</small></div>
        </section>
        {canManage && <div className="project-header-actions d-flex justify-content-end">
            <button className="btn d-inline-flex align-items-center justify-content-center btn-secondary btn-sm" onClick={() => { setProjectForm({ name: project.name, description: project.description || '' }); setShowProjectForm(true) }}>Edit project</button>
            {project.createdBy?.toString() === user?._id?.toString() && <button className="btn d-inline-flex align-items-center justify-content-center btn-danger btn-sm" onClick={deleteProject}><Trash2 size={14} /> Delete project</button>}
        </div>}
        {showProjectForm && <div className="dialog-overlay position-fixed d-grid" onMouseDown={(event) => event.target === event.currentTarget && setShowProjectForm(false)}>
            <div className="workspace-dialog">
              <div className="modal-heading d-flex align-items-start justify-content-between"><div><span className="eyebrow">PROJECT SETTINGS</span><h2>Edit project</h2></div><button className="icon-button flex-shrink-0" onClick={() => setShowProjectForm(false)} aria-label="Close"><X size={19} /></button></div>
              <form onSubmit={saveProject} className="stack-form d-grid">
                <label>Project name<input className="form-control" autoFocus required value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} /></label>
                <label>Description<textarea className="form-control" rows="3" value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} placeholder="What are you working on?" /></label>
                <div className="modal-actions justify-content-end gap-2"><button type="button" className="btn d-inline-flex align-items-center justify-content-center btn-secondary" onClick={() => setShowProjectForm(false)}>Cancel</button><button type="submit" className="btn d-inline-flex align-items-center justify-content-center btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save changes'} <Check size={15} /></button></div>
              </form>
            </div>
        </div>}

        <div className="project-tabs">
          <button className={activeTab === 'tasks' ? 'tab-active' : ''} onClick={() => setActiveTab('tasks')}><CheckCircle2 size={17} /> Tasks <span>{tasks.length}</span></button>
          <button className={activeTab === 'notes' ? 'tab-active' : ''} onClick={() => setActiveTab('notes')}><FileText size={17} /> Notes <span>{notes.length}</span></button>
          <button className={activeTab === 'team' ? 'tab-active' : ''} onClick={() => setActiveTab('team')}><Users size={17} /> Team <span>{members.length}</span></button>
        </div>

        {activeTab === 'tasks' && <section className="section-block project-section">
          <div className="section-heading d-flex justify-content-between"><div><h2>Project tasks</h2><p>Manage the next steps for this project.</p></div>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-primary" onClick={() => { setShowTaskForm(!showTaskForm); setError('') }}><Plus size={17} /> Add task</button>}</div>
          {showTaskForm && <form className="inline-form d-grid task-create-form" onSubmit={createTask}>
            <div className="inline-form-title d-flex align-items-center justify-content-between"><strong>New task</strong><button type="button" className="icon-button flex-shrink-0" onClick={() => setShowTaskForm(false)} aria-label="Close"><X size={18} /></button></div>
            <label>Task title<input className="form-control" autoFocus required value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="What needs to be done?" /></label>
            <label>Description <span className="optional-label">Optional</span><textarea className="form-control" rows="2" value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Add a few details" /></label>
            {memberOptions.length > 0 && <label>Assign to <span className="optional-label">Optional</span><select className="form-select" value={taskForm.assignedTo} onChange={(event) => setTaskForm({ ...taskForm, assignedTo: event.target.value })}><option value="">Unassigned</option>{memberOptions.map((member) => <option key={member.id} value={member.id}>{member.id === user?._id ? 'You' : `Member ${member.id.slice(-5)}`} · {member.role}</option>)}</select></label>}
            <div className="d-flex justify-content-end"><button className="btn d-inline-flex align-items-center justify-content-center btn-primary btn-sm" disabled={saving}>{saving ? 'Adding...' : 'Add task'} <Plus size={15} /></button></div>
          </form>}
          {tasks.length ? <div className="project-task-list overflow-hidden">{tasks.map((task) => <div className={`project-task-item${expandedTaskId === task._id ? ' task-item-expanded' : ''}`} key={task._id}>
            <article className="project-task-row d-flex align-items-center">
              <span className={`task-status-mark d-grid flex-shrink-0 status-${task.status || 'todo'}`}>{task.status === 'done' ? <CheckCircle2 size={18} /> : <Circle size={17} />}</span>
              <div className="project-task-copy"><strong>{task.title}</strong><p>{task.description || 'No description'}</p><small>{task.assignedTo?.username ? `Assigned to ${task.assignedTo.username}` : task.assignedTo?._id || task.assignedTo ? `Assigned · ${(task.assignedTo?._id || task.assignedTo).toString().slice(-6)}` : 'Unassigned'}</small></div>
              <div className="project-task-actions align-items-center"><TaskStatus value={task.status} />{canManage && <select className="form-select" aria-label={`Update status for ${task.title}`} value={task.status || 'todo'} onChange={(event) => updateTaskStatus(task, event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select>}<button className="btn d-inline-flex align-items-center justify-content-center btn-secondary btn-sm subtask-toggle" onClick={() => toggleSubtasks(task)} aria-expanded={expandedTaskId === task._id}><ListTodo size={15} /> Subtasks</button>{canManage && <button className="icon-button flex-shrink-0 danger-hover" onClick={() => deleteTask(task._id)} title="Delete task"><Trash2 size={16} /></button>}</div>
            </article>
            {expandedTaskId === task._id && <div className="subtask-panel">
              <div className="subtask-panel-heading justify-content-between"><strong>Subtasks</strong>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-secondary btn-sm" onClick={() => generateSubtasks(task)} disabled={generatingTaskId === task._id}><Sparkles size={15} />{generatingTaskId === task._id ? 'Generating...' : 'Generate with AI'}</button>}</div>
              {subtaskLoadingTaskId === task._id ? <div className="subtask-loading d-flex align-items-center gap-2"><span className="spinner rounded-circle" /> Loading subtasks...</div> : <>
                {(subtasksByTask[task._id] || []).length ? <ul className="subtask-list p-0 list-unstyled">{subtasksByTask[task._id].map((subtask) => <li key={subtask._id}>
                  <label><input type="checkbox" checked={subtask.isCompleted} disabled={updatingSubtaskId === subtask._id} onChange={(event) => updateSubtask(task._id, subtask, { isCompleted: event.target.checked })} /><span className={subtask.isCompleted ? 'subtask-completed' : ''}>{subtask.title}</span></label>
                  {canManage && <button className="icon-button flex-shrink-0 danger-hover" onClick={() => deleteSubtask(task._id, subtask._id)} title="Delete subtask"><Trash2 size={14} /></button>}
                </li>)}</ul> : <p className="muted-copy subtask-empty">No subtasks yet. Add one or generate suggestions with AI.</p>}
                {canManage && <form className="subtask-create-form d-flex gap-2" onSubmit={(event) => createSubtask(event, task)}><input className="form-control" required value={subtaskTitle} onChange={(event) => setSubtaskTitle(event.target.value)} placeholder="Add a subtask" aria-label="New subtask title" /><button className="btn d-inline-flex align-items-center justify-content-center btn-primary btn-sm" disabled={subtaskSaving || !subtaskTitle.trim()}>{subtaskSaving ? 'Adding...' : 'Add'} <Plus size={14} /></button></form>}
              </>}
            </div>}
          </div>)}</div> : <div className="empty-state d-grid text-center compact-empty"><div className="empty-icon d-grid"><CheckCircle2 size={22} /></div><h3>No tasks yet</h3><p>Tasks help the team turn this project into progress.</p>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-primary" onClick={() => setShowTaskForm(true)}><Plus size={16} /> Add your first task</button>}</div>}
        </section>}

        {activeTab === 'notes' && <section className="section-block project-section">
          <div className="section-heading d-flex justify-content-between"><div><h2>Project notes</h2><p>Keep important decisions and details together.</p></div>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-primary" onClick={() => { setShowNoteForm(!showNoteForm); setError('') }}><Plus size={17} /> Add note</button>}</div>
          {showNoteForm && <form className="inline-form d-grid" onSubmit={createNote}><div className="inline-form-title d-flex align-items-center justify-content-between"><strong>New note</strong><button type="button" className="icon-button flex-shrink-0" onClick={() => setShowNoteForm(false)} aria-label="Close"><X size={18} /></button></div><label>Note content<textarea className="form-control" rows="5" required value={noteContent} onChange={(event) => setNoteContent(event.target.value)} placeholder="Write an update, decision, or useful detail..." /></label><div className="d-flex justify-content-end"><button className="btn d-inline-flex align-items-center justify-content-center btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save note'} <Check size={15} /></button></div></form>}
          {notes.length ? <div className="notes-grid d-grid">{notes.map((note) => <article className="note-card" key={note._id}>
            {editingNote?._id === note._id ? <form onSubmit={saveNote} className="note-edit-form d-grid"><label>Edit note<textarea className="form-control" rows="5" required value={editingNote.content} onChange={(event) => setEditingNote({ ...editingNote, content: event.target.value })} /></label><div className="note-edit-actions d-flex justify-content-end"><button type="button" className="btn d-inline-flex align-items-center justify-content-center btn-secondary btn-sm" onClick={() => setEditingNote(null)}>Cancel</button><button className="btn d-inline-flex align-items-center justify-content-center btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save'} <Check size={14} /></button></div></form> : <>
              <div className="note-card-top justify-content-between"><span><FileText size={17} /> Project note</span>{canManage && <div className="note-actions d-flex"><button className="icon-button flex-shrink-0" onClick={() => setEditingNote({ _id: note._id, content: note.content })} title="Edit note"><FileText size={15} /></button><button className="icon-button flex-shrink-0 danger-hover" onClick={() => deleteNote(note._id)} title="Delete note"><Trash2 size={16} /></button></div>}</div><p>{note.content}</p><small>{note.createdBy?.username ? `Added by ${note.createdBy.username}` : 'Project team'} · {new Date(note.createdAt).toLocaleDateString()}</small>
            </>}</article>)}</div> : <div className="empty-state d-grid text-center compact-empty"><div className="empty-icon d-grid"><FileText size={22} /></div><h3>No notes yet</h3><p>Capture project context so everyone stays on the same page.</p>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-primary" onClick={() => setShowNoteForm(true)}><Plus size={16} /> Add a note</button>}</div>}
        </section>}

        {activeTab === 'team' && <section className="section-block project-section">
          <div className="section-heading d-flex justify-content-between"><div><h2>Project team</h2><p>People collaborating in this workspace.</p></div>{canManage && <button className="btn d-inline-flex align-items-center justify-content-center btn-primary" onClick={() => { setShowMemberForm(!showMemberForm); setError('') }}><Plus size={17} /> Add member</button>}</div>
          {showMemberForm && <form className="inline-form d-grid member-form" onSubmit={addMember}><div className="inline-form-title d-flex align-items-center justify-content-between"><strong>Invite a teammate</strong><button type="button" className="icon-button flex-shrink-0" onClick={() => setShowMemberForm(false)} aria-label="Close"><X size={18} /></button></div><label>Account email<input className="form-control" type="email" required value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} placeholder="teammate@company.com" /></label><label>Project role<select className="form-select" value={memberForm.role} onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}><option value="member">Member</option><option value="project_admin">Project admin</option><option value="admin">Admin</option></select></label><div className="d-flex justify-content-end"><button className="btn d-inline-flex align-items-center justify-content-center btn-primary btn-sm" disabled={saving}>{saving ? 'Adding...' : 'Add member'} <Plus size={15} /></button></div></form>}
          <div className="member-list overflow-hidden">{members.map((member) => {
            const memberId = member.user?._id || member.user
            const isSelf = memberId?.toString() === user?._id?.toString()
            return <article className="member-row d-flex align-items-center" key={member._id}><div className="avatar d-grid flex-shrink-0">{isSelf ? (user?.username || 'U').slice(0, 2).toUpperCase() : <Users size={16} />}</div><div className="member-copy"><strong>{isSelf ? user?.fullname || user?.username : `Member ${memberId?.toString().slice(-6)}`}{isSelf && <span className="you-label">You</span>}</strong><small>{isSelf ? user?.email : `Account ID · ${memberId}`}</small></div>{canManage ? <select className="form-select" aria-label="Member role" value={member.role} onChange={(event) => updateMemberRole(member, event.target.value)}><option value="member">Member</option><option value="project_admin">Project admin</option><option value="admin">Admin</option></select> : <span className="role-pill d-inline-flex align-items-center text-capitalize rounded-pill">{member.role}</span>}{canManage && !isSelf && <button className="icon-button flex-shrink-0 danger-hover" onClick={() => removeMember(member)} title="Remove member"><Trash2 size={16} /></button>}</article>
          })}</div>
          {!members.length && <div className="empty-state d-grid text-center compact-empty"><h3>No members found</h3><p>Team membership will appear here.</p></div>}
        </section>}
      </>}
    </>
  )
}
