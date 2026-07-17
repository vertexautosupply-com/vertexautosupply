import { useEffect, useRef, useState } from 'react'
import { PlusIcon, PhoneIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PHONE_DISPLAY, PHONE_TEL } from '@/components/navbar'

/**
 * FAQ — the six highest-anxiety questions a used engine/transmission buyer asks
 * before they'll trust an online seller. Each answer names the fear, dismantles
 * it with a concrete Vertex policy, and quietly contrasts us against the typical
 * junkyard/marketplace experience. Keep answers consistent with the guarantees
 * stated elsewhere on the site (12-mo warranty, 45-day no-restock returns,
 * 24–48hr insured freight, VIN-matched fitment, no charge until fitment is
 * confirmed by phone).
 *
 * Reveal-on-scroll here is deliberately SELF-CONTAINED and FAIL-OPEN: rows are
 * fully visible by default and merely animate in via the Web Animations API
 * (no opacity:0 resting state, no class toggling). That avoids two bugs the
 * shared `.reveal` observer is prone to: (1) content stuck invisible if the
 * observer never fires, and (2) a React re-render on tap wiping an imperatively
 * added `.in` class and making the card vanish.
 */
interface Faq {
  q: string
  a: string
}

const FAQS: Faq[] = [
  {
    q: 'How do I know the part will actually fit my vehicle?',
    a: "It's the question that keeps most people up at night — which is exactly why we never let you guess. Give us your VIN, or your year, make, and model, and a Vertex specialist matches the exact engine or transmission configuration your vehicle left the factory with: trim, drivetrain, and emissions specifics that generic listings quietly ignore. We confirm the fitment with you by phone before you pay a cent. If it wouldn't bolt in, it never ships.",
  },
  {
    q: 'What does "A-Grade certified" actually mean?',
    a: 'It means the unit earned it. Every engine and transmission is pulled from a verified, low-mileage donor, then compression-tested, leak-checked, and inspected against our own standard. Only the top tier passes — the rest never reach our shelves. Your part arrives with its inspection sheet right in the crate, so you’re not taking our word for it. You’re holding the proof.',
  },
  {
    q: 'What happens if the part fails after I install it?',
    a: 'Then we make it right — no interrogation, no fine print. Every engine and transmission ships with a full 12-month warranty: if a covered unit fails, we replace it or refund it. Most sellers in this market hand you 30 or 90 days and a phone number that goes nowhere. We give you a full year and a team that actually picks up. That warranty is the reason repair shops buy from us on repeat.',
  },
  {
    q: 'Do I have to pay everything upfront?',
    a: 'No — and you never send money into the dark. Nothing is charged through this website. You tell us your vehicle, we confirm the exact part and lock your price, and only then do you pay — once you know precisely what’s coming and when. Your payment is protected, your order is insured in transit, and a real person is accountable to you from the first quote to the moment it’s on your doorstep.',
  },
  {
    q: 'How fast will I get it — even across the country?',
    a: 'Fast, wherever you are. Your part leaves our Lindenhurst warehouse the day your order is confirmed and lands anywhere in the lower 48 within 24–48 hours: insured, tracked, and professionally crated so it arrives exactly as it left. No "three to four weeks," no mystery freight. You’ll have a tracking number before the box is even on the truck.',
  },
  {
    q: 'What if it’s the wrong part, or I change my mind?',
    a: "You have 45 days, and you won't get a lecture. Diagnoses change, plans change, and sometimes the right call is to send it back. Return any part within 45 days — unused, or even pulled back out — for a full refund, with no restocking fee buried in the fine print. It’s the safety net that makes saying yes easy: the risk is ours, not yours.",
  },
]

/** Fail-open scroll-in: elements are visible by default, animated in on view. */
function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!('IntersectionObserver' in window) || targets.length === 0) return

    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          const delay = Number(el.dataset.revealDelay ?? 0)
          el.animate(
            [
              { opacity: 0, transform: 'translateY(20px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 600, delay, easing: 'cubic-bezier(0.2, 0.6, 0.2, 1)', fill: 'both' },
          )
          obs.unobserve(el)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    targets.forEach((t) => observer.observe(t))
    return () => observer.disconnect()
  }, [])
  return ref
}

function FaqRow({
  item,
  index,
  isOpen,
  onToggle,
}: {
  item: Faq
  index: number
  isOpen: boolean
  onToggle: () => void
}) {
  const panelId = `faq-panel-${index}`
  const buttonId = `faq-button-${index}`
  return (
    // Static wrapper: no React-controlled className changes on tap, so nothing
    // an animation/observer touches here is ever wiped by a re-render.
    <div data-reveal data-reveal-delay={index * 60}>
      <div
        className={cn(
          'overflow-hidden rounded-2xl border bg-card transition-all duration-300',
          isOpen
            ? 'border-[rgba(96,165,250,0.45)] shadow-[0_20px_50px_rgba(37,99,235,0.15)]'
            : 'border-border hover:border-[rgba(96,165,250,0.3)]',
        )}
      >
        <h3>
          <button
            id={buttonId}
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={panelId}
            className="flex w-full cursor-pointer items-center gap-4 p-5 text-left transition-colors hover:bg-[rgba(96,165,250,0.03)] sm:gap-5 sm:p-6"
          >
            <span className="font-display text-base font-bold tracking-[0.2em] text-accent/70 tabular-nums sm:text-lg">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="flex-1 font-display text-lg font-bold uppercase leading-tight tracking-wide sm:text-xl">
              {item.q}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300',
                isOpen
                  ? 'rotate-[135deg] border-accent bg-accent text-accent-foreground'
                  : 'border-border text-accent',
              )}
            >
              <PlusIcon className="size-4" />
            </span>
          </button>
        </h3>
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className={cn(
            'grid transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(0.25,0.6,0.2,1)]',
            isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div className="overflow-hidden">
            <p
              className={cn(
                'px-5 pb-6 pl-[3.25rem] text-[15px] font-light leading-relaxed text-white/65 transition-opacity duration-300 sm:px-6 sm:pb-7 sm:pl-[3.9rem]',
                isOpen ? 'opacity-100 delay-100' : 'opacity-0',
              )}
            >
              {item.a}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const sectionRef = useRevealOnScroll<HTMLDivElement>()

  return (
    <section
      id="faq"
      aria-label="Frequently asked questions"
      className="relative scroll-mt-20 py-16 sm:py-24"
    >
      {/* faint centered glow gives the section its own quiet depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(37,99,235,0.1),transparent_70%)]"
      />
      <div ref={sectionRef} className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div data-reveal className="text-center">
          <p className="flex items-center justify-center gap-2.5 text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            <span className="h-px w-7 bg-gradient-to-r from-transparent to-accent" />
            Answers, before you ask
            <span className="h-px w-7 bg-gradient-to-l from-transparent to-accent" />
          </p>
          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            No surprises. <span className="text-accent">Just straight answers.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] font-light leading-relaxed text-white/60">
            Everything buyers want nailed down before they trust a used part online — fitment, quality, warranty,
            payment, and getting it back if it&apos;s not right. Here&apos;s exactly how Vertex handles each one.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3.5 sm:mt-14">
          {FAQS.map((item, i) => (
            <FaqRow
              key={item.q}
              item={item}
              index={i}
              isOpen={openIndex === i}
              onToggle={() => setOpenIndex((cur) => (cur === i ? null : i))}
            />
          ))}
        </div>

        <div
          data-reveal
          className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-8 text-center sm:mt-12"
        >
          <p className="font-display text-2xl font-extrabold uppercase tracking-wide sm:text-3xl">
            Still have a question?
          </p>
          <p className="max-w-md text-sm font-light leading-relaxed text-white/60">
            Talk to a real parts specialist — not a chatbot, not a call center. Two minutes on the phone and
            you&apos;ll know exactly what fits, what it costs, and when it lands.
          </p>
          <Button asChild size="lg" className="mt-1 gap-2 font-semibold">
            <a href={PHONE_TEL}>
              <PhoneIcon className="size-4" /> {PHONE_DISPLAY}
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
