import { cn } from '@/lib/utils'

interface OverviewCardProps {
  title: string
  description: string
  className?: string
  children?: React.ReactNode
  icon?: React.ReactNode
}

export const OverviewCard = ({
  title,
  description,
  className,
  children,
  icon,
}: OverviewCardProps) => {
  return (
    <div className={cn(
      'group rounded-lg border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:bg-white/8 hover:border-white/20',
      className
    )}>
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-white font-medium group-hover:text-cyan-300 transition-colors">{title}</h3>
          <p className="text-white/60 text-sm line-clamp-2">{description}</p>
        </div>
      </div>
      {children}
    </div>
  )
}