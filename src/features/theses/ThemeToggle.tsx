'use client';

// 01resolved.com's light/dark switch. It keeps the choice under the same "theme"
// key the main site uses, so both agree once this runs under 01resolved.com.
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.classList.contains('dark') ? 'light' : 'dark';
    root.classList.remove('light', 'dark');
    root.classList.add(next);
    root.style.colorScheme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be blocked; the switch still applies to this page.
    }
  };
  return (
    <button
      type='button'
      onClick={toggle}
      aria-label='Switch between light and dark mode'
      title='Switch between light and dark mode'
      className='flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-white/10 hover:text-white md:size-9'
    >
      <svg width='20' height='20' fill='none' aria-hidden='true' className='size-4.5 dark:hidden'>
        <path
          fill='currentColor'
          d='m17.455 11.97.725.191a.75.75 0 0 0-1.236-.74zM8.03 2.546l.549.51a.75.75 0 0 0-.74-1.235zm4.884 10.458a5.92 5.92 0 0 1-5.918-5.919h-1.5a7.42 7.42 0 0 0 7.418 7.419zm4.029-1.583a5.9 5.9 0 0 1-4.029 1.583v1.5c1.95 0 3.727-.754 5.050-1.985zm-.214.358a6.96 6.96 0 0 1-6.730 5.180v1.5a8.46 8.46 0 0 0 8.180-6.298zM10 16.959A6.96 6.96 0 0 1 3.042 10h-1.5A8.46 8.46 0 0 0 10 18.46zM3.042 10a6.96 6.96 0 0 1 5.180-6.729l-.383-1.450A8.46 8.46 0 0 0 1.542 10zm3.955-2.915c0-1.556.6-2.971 1.583-4.028L7.480 2.035a7.400 7.400 0 0 0-1.984 5.050z'
        />
      </svg>
      <svg width='20' height='20' fill='none' aria-hidden='true' className='hidden size-4.5 dark:block'>
        <path
          fill='currentColor'
          d='M10 1.542a.75.75 0 0 1 .75.75v1.25a.75.75 0 0 1-1.5 0v-1.25a.75.75 0 0 1 .75-.75m0 5.251a3.207 3.207 0 1 0 0 6.414 3.207 3.207 0 0 0 0-6.414M5.295 10a4.707 4.707 0 1 1 9.414 0 4.707 4.707 0 0 1-9.414 0m10.687-4.920a.75.75 0 0 0-1.060-1.060l-.884.884a.75.75 0 0 0 1.060 1.060zM18.458 10a.75.75 0 0 1-.75.75h-1.25a.75.75 0 0 1 0-1.5h1.25a.75.75 0 0 1 .75.75m-3.537 5.980a.75.75 0 1 0 1.060-1.060l-.884-.884a.75.75 0 1 0-1.060 1.060zM10 15.710a.75.75 0 0 1 .75.75v1.25a.75.75 0 0 1-1.5 0v-1.25a.75.75 0 0 1 .75-.75m-4.036-.612a.75.75 0 1 0-1.061-1.060l-.884.883a.75.75 0 0 0 1.060 1.061zM4.292 10a.75.75 0 0 1-.75.75h-1.25a.75.75 0 0 1 0-1.5h1.25a.75.75 0 0 1 .75.75m.610-4.036a.75.75 0 0 0 1.062-1.061l-.884-.884a.75.75 0 0 0-1.061 1.060z'
        />
      </svg>
    </button>
  );
}
