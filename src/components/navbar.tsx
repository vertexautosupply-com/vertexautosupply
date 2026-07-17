import { useEffect, useState } from 'react'
import { PhoneIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export const PHONE_DISPLAY = '+1 (332) 250-6823'
export const PHONE_TEL = 'tel:+13322506823'

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b border-transparent transition-all duration-300',
        scrolled && 'border-border bg-[rgba(5,8,16,0.82)] backdrop-blur-xl',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-[76px] sm:px-6 lg:px-8">
        <a href="#top" aria-label="Vertex Auto Supply — home" className="flex items-center gap-3">
          <img
            src="/assets/logo-mark.webp"
            alt=""
            width={40}
            height={40}
            className="size-9 rounded-lg object-cover sm:size-10"
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[19px] font-extrabold tracking-[0.22em] sm:text-[21px]">VERTEX</span>
            <span className="mt-1 text-[8px] font-semibold tracking-[0.4em] text-accent">AUTO SUPPLY</span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          <a href="#quote" className="text-sm text-white/65 transition-colors hover:text-white">
            Get a quote
          </a>
          <a href="#guarantees" className="text-sm text-white/65 transition-colors hover:text-white">
            Guarantees
          </a>
          <a href="#reviews" className="text-sm text-white/65 transition-colors hover:text-white">
            Reviews
          </a>
          <a href="#faq" className="text-sm text-white/65 transition-colors hover:text-white">
            FAQ
          </a>
        </nav>

        <Button asChild variant="outline" size="sm" className="h-10 gap-2 font-semibold">
          <a href={PHONE_TEL}>
            <PhoneIcon className="size-4 text-accent" />
            <span className="hidden sm:inline">{PHONE_DISPLAY}</span>
            <span className="sm:hidden">Call now</span>
          </a>
        </Button>
      </div>
    </header>
  )
}
