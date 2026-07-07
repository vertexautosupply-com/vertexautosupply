import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-12 w-full min-w-0 rounded-md border border-input bg-[rgba(5,8,16,0.6)] px-3.5 py-1 text-[15px] font-normal text-foreground transition-colors outline-none',
        'placeholder:text-white/30 selection:bg-primary selection:text-white',
        'focus-visible:border-accent focus-visible:bg-[rgba(10,22,40,0.7)]',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
