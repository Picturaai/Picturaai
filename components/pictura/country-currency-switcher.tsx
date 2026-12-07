'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, MapPin } from 'lucide-react'
import { useGeoPricing } from '@/hooks/use-geo-pricing'

interface CountryCurrencySwitcherProps {
  /** Compact mode fits neatly in top navigation bars; full shows country name */
  variant?: 'compact' | 'full'
  className?: string
}

export function CountryCurrencySwitcher({
  variant = 'compact',
  className = '',
}: CountryCurrencySwitcherProps) {
  const { country, countries, setCountryCode } = useGeoPricing()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Select country and currency, currently ${country.name} (${country.currency})`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary whitespace-nowrap ${
          variant === 'compact' ? 'h-9 px-3 text-xs font-medium' : 'h-10 px-4 text-xs sm:text-sm font-medium'
        }`}
      >
        <span aria-hidden="true" className="text-sm leading-none">
          {country.flag}
        </span>
        {variant === 'full' ? (
          <>
            <span className="font-semibold">{country.name}</span>
            <span className="text-muted-foreground">· {country.currency}</span>
          </>
        ) : (
          <>
            <span className="font-semibold">{country.code}</span>
            <span className="text-muted-foreground">· {country.currency}</span>
          </>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Country and currency"
          className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-card p-1.5 z-50"
        >
          <div className="flex items-center gap-1.5 border-b border-border px-3 py-2 mb-1">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="text-[11px] font-medium text-muted-foreground">
              Localized pricing &amp; currency
            </span>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-0.5">
            {countries.map((item) => {
              const selected = item.code === country.code
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setCountryCode(item.code)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-primary/10 text-foreground font-semibold'
                      : 'text-foreground/85 hover:bg-secondary'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span aria-hidden="true" className="text-sm leading-none shrink-0">
                      {item.flag}
                    </span>
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-muted-foreground">
                    <span>
                      {item.symbol.trim()} {item.currency}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
