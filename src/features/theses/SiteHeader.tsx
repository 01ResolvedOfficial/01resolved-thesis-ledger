import { Mark, Wordmark } from './Brand';

// The 01Resolved top bar. Links leave for the main site, where those pages live.
const SITE = 'https://01resolved.com';

const links = [
  { label: 'Ownership Coins', href: `${SITE}/ownership-coins` },
  { label: 'Decision Markets', href: `${SITE}/decision-markets` },
  { label: 'Research', href: `${SITE}/research/` },
] as const;

export function SiteHeader() {
  return (
    <header className='sticky top-0 z-100 h-16 bg-black py-4'>
      <div className='container flex flex-nowrap items-center justify-between gap-1'>
        <div className='flex shrink-0 flex-nowrap items-center gap-4'>
          <a href={SITE} className='inline-flex items-center gap-1 text-white sm:gap-2' aria-label='01Resolved'>
            <Mark className='h-8 w-4 overflow-visible md:h-9 md:w-4.5' />
            <Wordmark className='h-3.5 w-24 sm:w-28 md:h-4 md:w-31' />
          </a>
          <nav className='hidden flex-nowrap items-center gap-0 lg:flex xl:gap-4'>
            {links.map((link) => (
              <a key={link.href} href={link.href} className='group px-2 py-1 xl:px-4 xl:py-2'>
                <span className='font-medium text-[#e5e5e5] text-sm leading-normal transition-opacity duration-200 ease-in-out group-hover:opacity-50'>
                  {link.label}
                </span>
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className='border-t border-t-general-border bg-general-background'>
      <div className='container flex flex-wrap items-center justify-between gap-2 py-6 text-general-muted-foreground text-xs'>
        <span>
          Data:{' '}
          <a href={SITE} className='underline-offset-2 hover:underline'>
            01Resolved
          </a>{' '}
          and{' '}
          <a href='https://www.coingecko.com' className='underline-offset-2 hover:underline'>
            CoinGecko
          </a>
        </span>
        <span>Calls are scored on the CoinGecko price at 00:00 UTC. Published calls cannot be edited or deleted.</span>
      </div>
    </footer>
  );
}
