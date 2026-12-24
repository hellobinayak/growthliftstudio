import { OverviewCard } from '@/modules/overview/src/modules/content/components/overview-card'

interface OverviewPageProps {
  stats?: {
    title: string
    value: string | number
    subtitle?: string
  }[]
}

export const OverviewPage = ({ stats }: OverviewPageProps = {}) => {
  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        {/* Stats Summary */}
        {stats && stats.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            {stats.map((stat, index) => (
              <OverviewCard
                key={index}
                title={stat.title}
                description={stat.subtitle || ''}
              >
                <div className="mt-3 text-2xl font-bold text-cyan-400">{stat.value}</div>
              </OverviewCard>
            ))}
          </div>
        )}

        {/* Quick Actions / Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Placeholder cards for module navigation */}
          <OverviewCard
            title="CRM & Outreach"
            description="Manage leads, deals, and customer relationships"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
          <OverviewCard
            title="Content Studio"
            description="Create and manage blog posts and articles"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
          <OverviewCard
            title="Analytics"
            description="View performance metrics and reports"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
          <OverviewCard
            title="Tasks & Projects"
            description="Track projects and assign tasks"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
          <OverviewCard
            title="Knowledge Hub"
            description="Search and share knowledge articles"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
          <OverviewCard
            title="Integrations"
            description="Connect third-party tools and services"
          >
            <div className="mt-3 text-2xl font-bold text-cyan-400">→</div>
          </OverviewCard>
        </div>
      </div>
    </section>
  )
}