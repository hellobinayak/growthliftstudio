import * as React from 'react'
import {
  addDays,
  format,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
  startOfWeek,
} from 'date-fns'
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Circle,
  Kanban,
  Link2,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { useTasksStore } from '@/modules/tasks/hooks/use-tasks-store'
import { TaskDetailDrawer } from '@/modules/tasks/components/task-detail-drawer'
import {
  OPS_TEAM,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type OpsTask,
  type TaskPriority,
  type TaskStatus,
  type TasksTab,
} from '@/modules/tasks/types/daily-ops'

function parseNaturalDate(input: string): { cleanTitle: string; parsedDate: string | null } {
  const lower = input.toLowerCase()
  const now = startOfDay(new Date())
  const inDays = lower.match(/\bin\s+(\d+)\s+days?\b/)
  if (inDays) {
    return {
      cleanTitle: input.replace(inDays[0], '').trim(),
      parsedDate: format(addDays(now, Number(inDays[1])), 'yyyy-MM-dd'),
    }
  }
  if (/\btoday\b/.test(lower)) {
    return {
      cleanTitle: input.replace(/\btoday\b/i, '').trim(),
      parsedDate: format(now, 'yyyy-MM-dd'),
    }
  }
  if (/\btomorrow\b/.test(lower)) {
    return {
      cleanTitle: input.replace(/\btomorrow\b/i, '').trim(),
      parsedDate: format(addDays(now, 1), 'yyyy-MM-dd'),
    }
  }
  return { cleanTitle: input.trim(), parsedDate: null }
}

const TABS: Array<{ id: TasksTab; label: string }> = [
  { id: 'my-tasks', label: 'My Tasks' },
  { id: 'team', label: 'Team Tasks' },
  { id: 'projects', label: 'Projects' },
]

const STATUS_COLUMNS: TaskStatus[] = ['todo', 'in-progress', 'done']

export const TasksStudioPage = () => {
  const {
    state,
    isLiveSupabase,
    syncError,
    createTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    addComment,
    createProject,
    toggleProjectStatus,
    resetDemoData,
  } = useTasksStore()

  const [activeTab, setActiveTab] = React.useState<TasksTab>('my-tasks')
  const [teamView, setTeamView] = React.useState<'board' | 'table' | 'week'>('board')
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState('')
  const [projectFilter, setProjectFilter] = React.useState('all')
  const [assigneeFilter, setAssigneeFilter] = React.useState('all')
  const [draggedId, setDraggedId] = React.useState<string | null>(null)

  // Quick-add task state
  const [quickTitle, setQuickTitle] = React.useState('')
  const [quickPriority, setQuickPriority] = React.useState<TaskPriority>('Normal')
  const [quickDue, setQuickDue] = React.useState(() => format(new Date(), 'yyyy-MM-dd'))

  // New project state
  const [projName, setProjName] = React.useState('')
  const [projDesc, setProjDesc] = React.useState('')
  const [projOwner, setProjOwner] = React.useState<string>(OPS_TEAM[0])
  const [projDue, setProjDue] = React.useState(() => format(addDays(new Date(), 30), 'yyyy-MM-dd'))

  const projectMap = React.useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects],
  )
  const selectedTask = state.tasks.find((t) => t.id === selectedTaskId) ?? null
  const today = startOfDay(new Date())

  const nlPreview = React.useMemo(() => parseNaturalDate(quickTitle), [quickTitle])

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickTitle.trim()) return
    const finalTitle = nlPreview.cleanTitle || quickTitle.trim()
    const finalDue = nlPreview.parsedDate ?? quickDue
    createTask({
      title: finalTitle,
      priority: quickPriority,
      dueDate: finalDue,
      assignee: isLiveSupabase ? 'Binayak' : 'Weel',
      projectId: projectFilter !== 'all' ? projectFilter : null,
    })
    setQuickTitle('')
  }

  const handleRescheduleAllOverdue = () => {
    const todayStr = format(today, 'yyyy-MM-dd')
    for (const t of groupedMyTasks.overdue) {
      updateTask(t.id, { dueDate: todayStr })
    }
  }

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault()
    if (!projName.trim()) return
    createProject({
      name: projName,
      description: projDesc,
      owner: projOwner,
      dueDate: projDue,
    })
    setProjName('')
    setProjDesc('')
  }

  const currentUserLabel = isLiveSupabase ? 'Binayak' : 'Weel'
  const myTasks = React.useMemo(
    () => state.tasks.filter((t) => t.assignee === currentUserLabel),
    [state.tasks, currentUserLabel],
  )
  const groupedMyTasks = React.useMemo(() => {
    const overdue: OpsTask[] = []
    const dueToday: OpsTask[] = []
    const upcoming: OpsTask[] = []
    const later: OpsTask[] = []
    const completed: OpsTask[] = []
    const sevenDaysOut = addDays(today, 7)

    myTasks.forEach((t) => {
      if (t.status === 'done') {
        completed.push(t)
        return
      }
      const parsed = parseISO(t.dueDate)
      if (isBefore(parsed, today)) overdue.push(t)
      else if (isSameDay(parsed, today)) dueToday.push(t)
      else if (isBefore(parsed, sevenDaysOut)) upcoming.push(t)
      else later.push(t)
    })

    return { overdue, dueToday, upcoming, later, completed }
  }, [myTasks, today])

  const filteredTeam = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return state.tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false
      if (assigneeFilter !== 'all' && t.assignee !== assigneeFilter) return false
      if (q && !`${t.title} ${t.description}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [state.tasks, search, projectFilter, assigneeFilter])

  const renderTaskRow = (task: OpsTask) => {
    const proj = task.projectId ? projectMap.get(task.projectId) : null
    const isDone = task.status === 'done'
    return (
      <div
        key={task.id}
        className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[#F8FAFC]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleTaskDone(task.id)}
            aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
            className="shrink-0 text-[#64748B] hover:text-brand-cyan"
          >
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
            ) : (
              <Circle className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSelectedTaskId(task.id)}
            className="min-w-0 flex-1 text-left"
          >
            <p
              className={cn(
                'truncate text-[13px] font-medium',
                isDone ? 'text-[#64748B] line-through' : 'text-[#0F172A]',
              )}
            >
              {task.title}
            </p>
            {task.description && (
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[#475569]">
                {task.description.split('\n')[0]}
              </p>
            )}
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
              {proj && <span>{proj.name}</span>}
              {task.linkedEntity && (
                <span className="inline-flex items-center gap-1 text-brand-cyan/90">
                  <Link2 className="h-3 w-3" />
                  {task.linkedEntity.label}
                </span>
              )}
            </div>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-[11px]">
          <span className={cn('hidden sm:inline font-medium', TASK_PRIORITY_META[task.priority].className)}>
            {task.priority}
          </span>
          <span className="text-[#475569] tabular-nums">{task.dueDate}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              Tasks & Projects
            </h1>
            <span className="hidden h-3.5 w-px bg-white/[0.1] sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-[#64748B] sm:inline">Daily Operations</span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
                isLiveSupabase
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                  : 'bg-zinc-100 text-zinc-600 ring-zinc-200/80',
              )}
            >
              {isLiveSupabase ? 'Live · Supabase' : 'Local demo data'}
            </span>
          </div>

          {!isLiveSupabase && (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex h-[30px] items-center gap-1.5 glass-surface rounded-[24px] px-2.5 text-[11px] font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>

        <nav aria-label="Tasks sections" className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all mb-1',
                activeTab === t.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 md:px-6">
        {syncError && (
          <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80">
            Supabase sync error: {syncError}
          </div>
        )}
        {/* Quick Add Bar (shown on My Tasks & Team Tasks) */}
        {activeTab !== 'projects' && (
          <form
            onSubmit={handleQuickAdd}
            className="flex flex-wrap items-center gap-2 glass-surface rounded-[24px] p-3"
          >
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder='Quick add a task (try "Call Mark tomorrow" or "in 3 days")...'
              className="min-w-[200px] flex-1 rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
            />
            {nlPreview.parsedDate && (
              <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-semibold text-brand-cyan-ink ring-1 ring-cyan-200">
                Detected: {nlPreview.parsedDate}
              </span>
            )}
            <select
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
              className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
            >
              <option value="Low">Low</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
            <input
              type="date"
              value={quickDue}
              onChange={(e) => setQuickDue(e.target.value)}
              className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </button>
          </form>
        )}

        {/* MY TASKS */}
        {activeTab === 'my-tasks' && (
          <div className="space-y-5">
            {groupedMyTasks.overdue.length > 0 && (
              <Section
                title={`Overdue (${groupedMyTasks.overdue.length})`}
                rightAction={
                  <button
                    type="button"
                    onClick={handleRescheduleAllOverdue}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Reschedule all to Today
                  </button>
                }
              >
                <div className="divide-y divide-[#F1F5F9] rounded-2xl border border-[#F87171]/25 bg-[#FFFFFF]">
                  {groupedMyTasks.overdue.map(renderTaskRow)}
                </div>
              </Section>
            )}

            <Section title={`Today (${groupedMyTasks.dueToday.length})`}>
              <div className="divide-y divide-[#F1F5F9] glass-surface rounded-[24px]">
                {groupedMyTasks.dueToday.length === 0 ? (
                  <p className="p-5 text-[12px] text-[#64748B]">Nothing else due today.</p>
                ) : (
                  groupedMyTasks.dueToday.map(renderTaskRow)
                )}
              </div>
            </Section>

            <Section title={`Upcoming (${groupedMyTasks.upcoming.length})`}>
              <div className="divide-y divide-[#F1F5F9] glass-surface rounded-[24px]">
                {groupedMyTasks.upcoming.length === 0 ? (
                  <p className="p-5 text-[12px] text-[#64748B]">No upcoming tasks in the next 7 days.</p>
                ) : (
                  groupedMyTasks.upcoming.map(renderTaskRow)
                )}
              </div>
            </Section>

            {groupedMyTasks.later.length > 0 && (
              <Section title={`Later (${groupedMyTasks.later.length})`} defaultOpen={false}>
                <div className="divide-y divide-[#F1F5F9] glass-surface rounded-[24px]">
                  {groupedMyTasks.later.map(renderTaskRow)}
                </div>
              </Section>
            )}

            <Section title={`Completed (${groupedMyTasks.completed.length})`} defaultOpen={false}>
              <div className="divide-y divide-[#F1F5F9] glass-surface rounded-[24px]">
                {groupedMyTasks.completed.length === 0 ? (
                  <p className="p-5 text-[12px] text-[#64748B]">No completed tasks yet.</p>
                ) : (
                  groupedMyTasks.completed.map(renderTaskRow)
                )}
              </div>
            </Section>
          </div>
        )}

        {/* TEAM TASKS */}
        {activeTab === 'team' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 glass-surface rounded-[24px] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tasks..."
                    className="w-48 rounded border border-[#E5E7EB] bg-[#F7F8FA] py-1.5 pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
                  />
                </div>
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
                >
                  <option value="all">All projects</option>
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
                >
                  <option value="all">All assignees</option>
                  {OPS_TEAM.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex rounded border border-[#E5E7EB] bg-[#F7F8FA] p-0.5">
                <button
                  type="button"
                  onClick={() => setTeamView('board')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium',
                    teamView === 'board' ? 'bg-brand-navy text-white' : 'text-[#64748B]',
                  )}
                >
                  <Kanban className="h-3.5 w-3.5" />
                  Board
                </button>
                <button
                  type="button"
                  onClick={() => setTeamView('table')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium',
                    teamView === 'table' ? 'bg-brand-navy text-white' : 'text-[#64748B]',
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setTeamView('week')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium',
                    teamView === 'week' ? 'bg-brand-navy text-white' : 'text-[#64748B]',
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Week
                </button>
              </div>
            </div>

            {teamView === 'week' ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
                {Array.from({ length: 7 }).map((_, i) => {
                  const day = addDays(startOfWeek(today, { weekStartsOn: 1 }), i)
                  const dayKey = format(day, 'yyyy-MM-dd')
                  const dayTasks = filteredTeam.filter((t) => t.dueDate === dayKey)
                  const isTodayCol = isSameDay(day, today)
                  return (
                    <div
                      key={dayKey}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggedId) {
                          updateTask(draggedId, { dueDate: dayKey })
                          setDraggedId(null)
                        }
                      }}
                      className={cn(
                        'glass-surface flex min-h-[260px] flex-col rounded-[20px] p-2.5',
                        isTodayCol && 'ring-2 ring-brand-cyan/70',
                      )}
                    >
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="text-[11px] font-bold text-brand-navy">
                          {format(day, 'EEE d')}
                        </span>
                        <span className="text-[10px] text-zinc-400">{dayTasks.length}</span>
                      </div>
                      <div className="space-y-1.5">
                        {dayTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            draggable
                            onDragStart={() => setDraggedId(task.id)}
                            onDragEnd={() => setDraggedId(null)}
                            onClick={() => setSelectedTaskId(task.id)}
                            className="w-full rounded-xl bg-white p-2 text-left text-[11px] font-medium text-brand-navy shadow-xs ring-1 ring-zinc-200/70 hover:ring-brand-cyan"
                          >
                            <span className={cn(task.status === 'done' && 'line-through text-zinc-400')}>
                              {task.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : teamView === 'board' ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {STATUS_COLUMNS.map((status) => {
                  const colTasks = filteredTeam.filter((t) => t.status === status)
                  const meta = TASK_STATUS_META[status]
                  return (
                    <div
                      key={status}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggedId) {
                          updateTask(draggedId, { status })
                          setDraggedId(null)
                        }
                      }}
                      className="flex min-h-[360px] flex-col rounded-[24px] border border-white/80 bg-white/55 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(13,27,42,0.08)]"
                    >
                      <div className="flex items-center gap-2 border-b border-[#E5E7EB] px-3 py-2.5">
                        <span className={cn('h-2 w-2 rounded-full', meta.dot)} />
                        <h3 className="text-[12px] font-semibold text-[#334155]">{meta.label}</h3>
                        <span className="text-[11px] text-[#64748B] tabular-nums">
                          {colTasks.length}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-2">
                        {colTasks.map((task) => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={() => setDraggedId(task.id)}
                            onDragEnd={() => setDraggedId(null)}
                            onClick={() => setSelectedTaskId(task.id)}
                            className="cursor-pointer glass-surface rounded-[24px] p-3 hover:border-[#94A3B8]"
                          >
                            <p className="text-[12px] font-medium text-[#0F172A]">{task.title}</p>
                            {task.linkedEntity && (
                              <p className="mt-1.5 flex items-center gap-1 truncate text-[10px] text-brand-cyan">
                                <Link2 className="h-3 w-3 shrink-0" />
                                {task.linkedEntity.label}
                              </p>
                            )}
                            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#64748B]">
                              <span className={TASK_PRIORITY_META[task.priority].className}>
                                {task.priority} · {task.assignee}
                              </span>
                              <span className="tabular-nums">{task.dueDate}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="overflow-x-auto glass-surface rounded-[24px]">
                <table className="w-full min-w-[680px] text-left text-[12px]">
                  <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Task</th>
                      <th className="px-3 py-2.5">Project</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Assignee</th>
                      <th className="px-3 py-2.5">Priority</th>
                      <th className="px-4 py-2.5 text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredTeam.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTaskId(t.id)}
                        className="cursor-pointer hover:bg-[#F8FAFC]"
                      >
                        <td className="px-4 py-2.5 font-medium text-[#0F172A]">{t.title}</td>
                        <td className="px-3 py-2.5 text-[#475569]">
                          {t.projectId ? projectMap.get(t.projectId)?.name ?? '—' : 'General'}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-medium', TASK_STATUS_META[t.status].badge)}>
                            {TASK_STATUS_META[t.status].label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[#475569]">{t.assignee}</td>
                        <td className={cn('px-3 py-2.5 font-medium', TASK_PRIORITY_META[t.priority].className)}>
                          {t.priority}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#475569] tabular-nums">
                          {t.dueDate}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PROJECTS */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateProject}
              className="grid grid-cols-1 gap-2.5 glass-surface rounded-[24px] p-3.5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Project name *"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8]"
              />
              <input
                type="text"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short description"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8]"
              />
              <select
                value={projOwner}
                onChange={(e) => setProjOwner(e.target.value)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
              >
                {OPS_TEAM.map((m) => (
                  <option key={m} value={m}>
                    Owner: {m}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={projDue}
                onChange={(e) => setProjDue(e.target.value)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
              >
                <Plus className="h-3.5 w-3.5" />
                New Project
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {state.projects.map((p) => {
                const projTasks = state.tasks.filter((t) => t.projectId === p.id)
                const doneCount = projTasks.filter((t) => t.status === 'done').length
                const pct = projTasks.length > 0 ? Math.round((doneCount / projTasks.length) * 100) : 0

                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between glass-surface rounded-[24px] p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h3>
                        <button
                          type="button"
                          onClick={() => toggleProjectStatus(p.id)}
                          className={cn(
                            'rounded border px-2 py-0.5 text-[10px] font-medium capitalize',
                            p.status === 'active'
                              ? 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]'
                              : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
                          )}
                        >
                          {p.status}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[#475569]">
                        {p.description || 'No description'}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-3">
                      <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
                        <span>
                          {doneCount} / {projTasks.length} tasks done
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <div
                          className="h-full rounded-full bg-brand-cyan transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] text-[#64748B]">
                        <span>Owner: {p.owner}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setProjectFilter(p.id)
                            setActiveTab('team')
                          }}
                          className="text-brand-cyan hover:underline"
                        >
                          View tasks
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <TaskDetailDrawer
        task={selectedTask}
        projects={state.projects}
        comments={state.comments}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={updateTask}
        onDelete={deleteTask}
        onAddComment={addComment}
      />
    </div>
  )
}
