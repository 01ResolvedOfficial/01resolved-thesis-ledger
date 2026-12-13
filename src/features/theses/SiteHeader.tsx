import { siteHref } from '@/lib/site';
import { Mark, Wordmark } from './Brand';
import { LogIn, Search } from './icons';
import { MobileNav } from './MobileNav';
import { ThemeToggle } from './ThemeToggle';

// The 01Resolved top bar. Its links stay on the host serving this page, so staging stays on staging.
const links = [
  { label: 'Ownership Coins', href: siteHref('/ownership-coins') },
  { label: 'Decision Markets', href: siteHref('/decision-markets') },
  { label: 'Research', href: siteHref('/research/') },
] as const;

export function SiteHeader() {
  return (
    <header className='sticky top-0 z-100 h-16 bg-black py-4 dark:shadow-[inset_0_-1px_0_#1f1f1f]'>
      <div className='container flex flex-nowrap items-center justify-between gap-1'>
        <div className='flex shrink-0 flex-nowrap items-center gap-4'>
          <div className='flex items-center gap-0.5'>
            <MobileNav
              links={links}
              homeHref={siteHref('/')}
              searchHref={siteHref('/ownership-coins')}
              signInHref={siteHref('/')}
              footerHrefs={{
                about: siteHref('/about'),
                pricing: siteHref('/pricing'),
                docs: siteHref('/docs'),
                privacy: siteHref('/privacy-policy'),
                terms: siteHref('/terms-of-service'),
              }}
            />
            <a
              href={siteHref('/')}
              className='inline-flex items-center gap-1 text-white sm:gap-2'
              aria-label='01Resolved'
            >
              <Mark className='h-8 w-4 overflow-visible md:h-9 md:w-4.5' />
              <Wordmark className='h-3.5 w-24 max-[380px]:w-21 sm:w-28 md:h-4 md:w-31' />
            </a>
          </div>
          <nav className='hidden flex-nowrap items-center gap-0 min-[68rem]:flex xl:gap-4'>
            {links.map((link) => (
              <a key={link.href} href={link.href} className='group px-2 py-1 xl:px-4 xl:py-2'>
                <span className='font-medium text-[#e5e5e5] text-sm leading-normal transition-opacity duration-200 ease-in-out group-hover:opacity-50'>
                  {link.label}
                </span>
              </a>
            ))}
          </nav>
        </div>
        <div className='flex min-w-0 flex-nowrap items-center gap-2 xl:gap-4'>
          <a
            href={siteHref('/ownership-coins')}
            className='relative hidden h-9 min-w-24 shrink items-center rounded-md border border-[#171717] bg-input pr-3 pl-10 text-general-muted-foreground text-sm shadow-xs lg:flex lg:w-44 xl:w-64'
          >
            <Search className='-translate-y-1/2 absolute top-1/2 left-3 size-4 text-neutral-600' aria-hidden='true' />
            Search
          </a>
          <ThemeToggle />
          <a
            href={siteHref('/')}
            className='inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#F5F5F5] px-4 py-2 font-medium text-[#0A0A0A] text-sm shadow-xs transition-all hover:bg-[rgba(245,245,245,0.5)]'
          >
            <LogIn className='hidden size-4 text-[#0A0A0A] md:block' />
            Sign In
          </a>
        </div>
      </div>
    </header>
  );
}

const footerLink =
  'font-medium text-general-muted-foreground text-xs transition-opacity hover:opacity-70 md:text-sm lg:order-0';
const social =
  'rounded-xs border border-general-border p-2 transition-opacity duration-100 ease-linear hover:opacity-70';

// The 01Resolved footer, as on 01resolved.com.
export function SiteFooter() {
  return (
    <footer className='border-t border-t-general-border bg-general-background-alt'>
      <div className='container flex flex-col items-start justify-center gap-4 pt-4 md:min-h-21 md:items-center md:justify-between md:gap-6 lg:min-h-23.5 lg:flex-row lg:items-center lg:gap-4'>
        <div className='flex items-center gap-4'>
          <a
            href={siteHref('/')}
            className='inline-flex items-center gap-2 text-general-muted-foreground'
            aria-label='01Resolved'
          >
            <Mark className='h-9 w-4.5 overflow-visible' />
            <Wordmark className='h-4 w-31' />
          </a>
          <a href='https://x.com/01Resolved' target='_blank' rel='noopener noreferrer' className={social}>
            <span className='sr-only'>X</span>
            <svg viewBox='0 0 12 12' className='size-3 text-general-muted-foreground md:size-4' aria-hidden='true'>
              <path
                fill='currentColor'
                d='M9.45.577h1.841L7.27 5.17 12 11.424H8.297L5.395 7.633 2.08 11.424H.234l4.3-4.915L0 .577h3.797l2.62 3.465zm-.646 9.747h1.019L3.241 1.62H2.146z'
              />
            </svg>
          </a>
          <a href='https://t.me/Official01Resolved' target='_blank' rel='noopener noreferrer' className={social}>
            <span className='sr-only'>Telegram</span>
            <svg viewBox='0 0 16 16' className='size-3 text-general-muted-foreground md:size-4' aria-hidden='true'>
              <path
                fill='currentColor'
                d='M8 0a7.999 7.999 0 1 1 0 15.998A7.999 7.999 0 0 1 8 0m3.271 4.815c-.3.006-.762.166-2.985 1.09q-1.166.486-4.665 2.01-.567.226-.595.441c-.035.277.364.364.864.527.408.133.959.288 1.244.294q.39.008.867-.32 3.264-2.204 3.375-2.231c.05-.011.119-.026.165.016s.043.12.038.141c-.039.17-2.087 2.031-2.204 2.154-.45.467-.963.753-.173 1.274.684.45 1.082.737 1.785 1.2.45.294.803.643 1.268.6.214-.019.434-.22.546-.82.265-1.416.786-4.487.906-5.752a1.4 1.4 0 0 0-.012-.314.35.35 0 0 0-.114-.217.53.53 0 0 0-.31-.093'
              />
            </svg>
          </a>
        </div>
        <div className='flex flex-col items-start gap-4 max-md:w-full md:gap-6 lg:flex-row lg:items-center lg:gap-4'>
          <div className='gap-2 max-md:grid max-md:w-full max-md:grid-cols-2 md:flex md:items-center md:gap-4'>
            <a href={siteHref('/about')} target='_blank' rel='noopener noreferrer' className={`order-1 ${footerLink}`}>
              About
            </a>
            <a
              href='https://openbooks.tech/'
              target='_blank'
              rel='noopener noreferrer'
              className={`order-3 text-nowrap ${footerLink}`}
            >
              OpenBooks
            </a>
            <a href={siteHref('/pricing')} className={`order-6 text-nowrap ${footerLink}`}>
              API &amp; MCP
            </a>
            <a
              href={siteHref('/docs')}
              target='_blank'
              rel='noopener noreferrer'
              className={`order-5 text-nowrap ${footerLink}`}
            >
              Docs
            </a>
            <a href={siteHref('/privacy-policy')} className={`order-2 ${footerLink}`}>
              Privacy Policy
            </a>
            <a href={siteHref('/terms-of-service')} className={`order-4 ${footerLink}`}>
              Terms of Service
            </a>
          </div>
          <p className='text-center text-general-muted-foreground text-xs leading-normal md:text-sm'>
            © 2026 All rights reserved
          </p>
        </div>
      </div>
    </footer>
  );
}
