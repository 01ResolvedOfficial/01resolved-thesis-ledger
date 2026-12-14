'use client';
// A table footer like 01R's: rows per page, "Showing 1-10 of 42 trades" (noun is singular), then page buttons.
// Page and size live in the URL, so the server renders only the rows shown.
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { buttonClass, cn, PAGE_SIZES, TEXT } from './ui';

/** 1 … 4 5 6 … 12, as 01R shows it. */
function pageNumbers(page: number, pages: number): (number | '…')[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const start = Math.max(page - 1, 2);
  const end = Math.min(page + 1, pages - 1);
  return [
    1,
    ...(start > 2 ? (['…'] as const) : []),
    ...Array.from({ length: end - start + 1 }, (_, i) => start + i),
    ...(end < pages - 1 ? (['…'] as const) : []),
    pages,
  ];
}

export function Pagination({ page, size, total, noun }: { page: number; size: number; total: number; noun: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const pages = Math.max(1, Math.ceil(total / size));
  const go = (next: { page?: number; size?: number }) => {
    const q = new URLSearchParams(params.toString());
    q.set('page', String(next.page ?? page));
    q.set('size', String(next.size ?? size));
    router.push(`${path}?${q.toString()}`, { scroll: false });
  };
  const first = (page - 1) * size + 1;
  const last = Math.min(page * size, total);

  return (
    <div className='flex items-center justify-center overflow-x-auto py-0.5 lg:justify-between'>
      <div className='hidden items-center gap-2 lg:flex'>
        <span className='relative inline-flex'>
          <select
            aria-label='Rows per page'
            value={size}
            onChange={(e) => go({ page: 1, size: Number(e.target.value) })}
            className={cn(
              buttonClass('outline', 'default', 'appearance-none pr-9 pl-3 text-general-foreground'),
              'cursor-pointer'
            )}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-general-muted-foreground' />
        </span>
        <span className={cn(TEXT, 'text-nowrap text-general-muted-foreground text-sm')}>
          Showing {first}-{last} of {total} {total === 1 ? noun : `${noun}s`}
        </span>
      </div>
      <div className='flex items-center'>
        <button
          type='button'
          className={buttonClass('ghost')}
          disabled={page <= 1}
          onClick={() => go({ page: page - 1 })}
        >
          <ChevronLeft />
          <span className='hidden lg:inline'>Previous</span>
        </button>
        <div className='flex items-center gap-2'>
          {pageNumbers(page, pages).map((p, i) =>
            p === '…' ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: two gaps can show at once
              <span key={`gap-${i}`} className='px-2 text-general-muted-foreground'>
                ...
              </span>
            ) : (
              <button
                type='button'
                key={p}
                aria-current={p === page ? 'page' : undefined}
                className={buttonClass(p === page ? 'outline' : 'ghost', 'default', 'min-w-8.5 px-3')}
                onClick={() => go({ page: p })}
              >
                {p}
              </button>
            )
          )}
        </div>
        <button
          type='button'
          className={buttonClass('ghost')}
          disabled={page >= pages}
          onClick={() => go({ page: page + 1 })}
        >
          <span className='hidden lg:inline'>Next</span>
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
