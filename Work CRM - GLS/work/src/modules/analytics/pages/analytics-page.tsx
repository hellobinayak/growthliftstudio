import { analyticsSampleData } from '@/data/sample-data'

export const AnalyticsPage = () => {
  const metrics = analyticsSampleData.metrics || []
  const placeholder = analyticsSampleData.placeholder || 'No metrics available.'

  if (metrics.length > 0) {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Analytics</h1>
            <p className="text-white/60">Track your performance metrics</p>
          </header>
          <div className="text-white/50 text-sm py-8">
            <span className="animate-spin inline-block mr-2">...</span>
            {placeholder}
          </div>
        </div>
      </section>
    )
  }

  return null
}
