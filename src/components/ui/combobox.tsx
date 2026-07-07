import * as React from 'react'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'

interface ComboboxProps {
  options: string[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  loading?: boolean
  id?: string
  className?: string
}

/**
 * Searchable type-to-filter select: tap to open, type to narrow, tap to pick.
 * Built for thumbs — 44px+ targets, full-width panel on small screens.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = 'Type to search…',
  emptyText = 'No matches.',
  disabled,
  loading,
  id,
  className,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          disabled={disabled || loading}
          className={cn(
            'flex h-12 w-full items-center justify-between gap-2 rounded-md border border-input bg-[rgba(5,8,16,0.6)] px-3.5 text-left text-[15px] font-normal transition-colors outline-none cursor-pointer',
            'hover:border-[rgba(96,165,250,0.4)] focus-visible:border-accent',
            'disabled:cursor-not-allowed disabled:opacity-45',
            value ? 'text-foreground' : 'text-white/35',
            className,
          )}
        >
          <span className="truncate">{loading ? 'Loading…' : value || placeholder}</span>
          <ChevronDownIcon
            className={cn('size-4 shrink-0 text-accent/70 transition-transform', open && 'rotate-180')}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-56 p-0"
        onOpenAutoFocus={(e) => {
          // keep focus on the search input, not the list
          e.preventDefault()
          ;(e.currentTarget as HTMLElement | null)?.querySelector('input')?.focus()
        }}
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option}
                  value={option}
                  onSelect={(selected) => {
                    onChange(selected === value ? '' : selected)
                    setOpen(false)
                  }}
                >
                  <CheckIcon className={cn('size-4 text-accent', value === option ? 'opacity-100' : 'opacity-0')} />
                  {option}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
