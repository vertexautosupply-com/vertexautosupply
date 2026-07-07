import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-b from-[#3b76f0] via-primary to-[#1d4fc4] text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_28px_rgba(37,99,235,0.38)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_14px_36px_rgba(37,99,235,0.55)] hover:-translate-y-px active:translate-y-0',
        outline:
          'border border-[rgba(96,165,250,0.35)] bg-primary/10 text-foreground hover:bg-primary/20 hover:border-accent',
        ghost: 'text-foreground hover:bg-primary/15',
        link: 'text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-6 has-[>svg]:px-5',
        sm: 'h-9 rounded-md px-4 text-[13px]',
        lg: 'h-13 rounded-lg px-8 text-base',
        icon: 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
