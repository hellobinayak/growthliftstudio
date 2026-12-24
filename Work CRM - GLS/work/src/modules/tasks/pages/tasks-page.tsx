import { tasksSampleData } from '@/data/sample-data'

export const TasksPage = () => {
  const tasks = tasksSampleData.tasks || []
  const placeholder = tasksSampleData.placeholder || 'No tasks found. Create your first task.'

  if (tasks.length > 0) {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Tasks</h1>
            <p className="text-white/60">Manage your projects and tasks</p>
          </header>
          <div className="text-white/50 text-sm py-8">
            <span className="animate-spin inline-block mr-2">...</span>
            {placeholder}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Tasks</h1>
          <p className="text-white/60">Manage your projects and tasks</p>
        </header>
        <div className="text-white/50 text-sm py-8">
          <span className="animate-spin inline-block mr-2">...</span>
          {placeholder}
        </div>
      </div>
    </section>
  )
}
