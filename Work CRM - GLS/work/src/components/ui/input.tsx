import * as React from 'react'
import { cn } from '@/lib/utils'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && <label className="block text-sm text-white/70 mb-1">{label}</label>}
        <input
          ref={ref}
          className={cn(
            'w-full px-3 py-2 text-sm rounded-md bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-colors disabled:opacity-50 disabled:pointer-events-none',
            error && 'border-red-500',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
        {helperText && !error && <p className="mt-1 text-xs text-white/40">{helperText}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'

