import localFont from 'next/font/local';

// Open Sauce One, the 01Resolved typeface, self-hosted as in 01resolved-web.
export const fontOpenSauceOne = localFont({
  src: [
    { path: '../assets/fonts/open-sauce-one-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../assets/fonts/open-sauce-one-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../assets/fonts/open-sauce-one-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../assets/fonts/open-sauce-one-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-open-sauce-one',
  display: 'swap',
});
