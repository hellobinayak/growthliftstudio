import { integrationsSampleData } from '@/data/sample-data'

export const IntegrationsPage = () => {
  const integrations = integrationsSampleData.integrations || []
  const placeholder = integrationsSampleData.placeholder || 'No integrations found.'

  if (integrations.length > 0) {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Integrations</h1>
            <p className="text-white/60">Connect third-party services</p>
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
          <h1 className="text-3xl font-bold text-white mb-2">Integrations</h1>
          <p className="text-white/60">Connect third-party services</p>
        </header>
        <div className="text-white/50 text-sm py-8">
          <span className="animate-spin inline-block mr-2">...</span>
          {placeholder}
        </div>
      </div>
    </section>
  )
}
