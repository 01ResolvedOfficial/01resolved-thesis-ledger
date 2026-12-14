// 01resolved.com's own icons, from 01resolved-web's asset set and its project tabs, with lucide's names
// so they drop in where lucide was. Lucide stays for icons 01resolved.com has none of, as it does there.

import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export const ArrowLeft = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 24 24' fill='none' aria-hidden {...props}>
    <path
      d='m12 19-7-7 7-7m7 7H5'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const Calendar = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 16' fill='none' aria-hidden {...props}>
    <path
      d='M10.667.583a.75.75 0 0 1 .75.75v.584h1.25c1.15 0 2.083.933 2.083 2.083v9.334c0 1.15-.933 2.083-2.083 2.083H3.333a2.084 2.084 0 0 1-2.083-2.083V4c0-1.15.933-2.083 2.083-2.083h1.25v-.584a.75.75 0 0 1 1.5 0v.584h3.834v-.584a.75.75 0 0 1 .75-.75M2.75 13.334c0 .322.261.583.583.583h9.334a.584.584 0 0 0 .583-.583V7.417H2.75zm.583-9.917A.583.583 0 0 0 2.75 4v1.917h10.5V4a.583.583 0 0 0-.583-.583h-1.25V4a.75.75 0 0 1-1.5 0v-.583H6.083V4a.75.75 0 0 1-1.5 0v-.583zM.01.01H0V0h.01z'
      fill='currentColor'
    />
  </svg>
);

export const Camera = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 14' fill='none' aria-hidden {...props}>
    <path
      d='M8.95801 0.666992C9.14343 0.666992 9.31973 0.749204 9.43848 0.891602L10.918 2.66699H12.625C13.1443 2.66699 13.6425 2.87308 14.0098 3.24023C14.3769 3.60742 14.5829 4.10573 14.583 4.625V10.625C14.5829 11.1442 14.3768 11.6426 14.0098 12.0098C13.6425 12.3768 13.1442 12.584 12.625 12.584H1.95801C1.43886 12.5838 0.940347 12.3769 0.573242 12.0098C0.206264 11.6426 8.61223e-05 11.1441 0 10.625V4.625C8.62057e-05 4.10589 0.206264 3.60739 0.573242 3.24023C0.940347 2.87313 1.43886 2.66716 1.95801 2.66699H3.66602L5.14453 0.891602L5.19238 0.84082C5.30801 0.729934 5.46303 0.667076 5.625 0.666992H8.95801ZM4.43848 3.69238C4.31974 3.83456 4.14327 3.91699 3.95801 3.91699H1.95801C1.77038 3.91716 1.58972 3.99134 1.45703 4.12402C1.32447 4.25675 1.25009 4.43741 1.25 4.625V10.625C1.25009 10.8126 1.32447 10.9932 1.45703 11.126C1.58972 11.2587 1.77038 11.3338 1.95801 11.334H12.625C12.8127 11.334 12.9932 11.2586 13.126 11.126C13.2586 10.9932 13.3329 10.8127 13.333 10.625V4.625C13.3329 4.43726 13.2587 4.25678 13.126 4.12402C12.9932 3.99129 12.8128 3.91699 12.625 3.91699H10.625C10.4396 3.9169 10.2632 3.83478 10.1445 3.69238L8.66602 1.91699H5.91797L4.43848 3.69238ZM7.29199 4.66699C8.74174 4.66699 9.91699 5.84224 9.91699 7.29199C9.91682 8.74159 8.74163 9.91699 7.29199 9.91699C5.84235 9.91699 4.66717 8.74159 4.66699 7.29199C4.66699 5.84224 5.84224 4.66699 7.29199 4.66699ZM7.29199 5.91699C6.5326 5.91699 5.91699 6.5326 5.91699 7.29199C5.91717 8.05123 6.53271 8.66699 7.29199 8.66699C8.05128 8.66699 8.66682 8.05123 8.66699 7.29199C8.66699 6.5326 8.05138 5.91699 7.29199 5.91699Z'
      fill='currentColor'
    />
  </svg>
);

export const ChartColumn = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      fill='currentColor'
      d='M2 1.25a.75.75 0 0 1 .75.75v10.667l.012.114a.58.58 0 0 0 .571.469H14a.75.75 0 0 1 0 1.5H3.333a2.083 2.083 0 0 1-2.073-1.877l-.01-.206V2A.75.75 0 0 1 2 1.25m4.812 3.34A1.42 1.42 0 0 1 8.084 6v4.666c0 .782-.635 1.417-1.417 1.417H5.334a1.417 1.417 0 0 1-1.417-1.417V6c0-.782.635-1.417 1.417-1.417h1.333zm5.333-2A1.42 1.42 0 0 1 13.417 4v6.666c0 .782-.635 1.417-1.417 1.417h-1.333a1.417 1.417 0 0 1-1.417-1.417V4c0-.782.635-1.417 1.417-1.417H12zm-6.728 7.993h1.167v-4.5H5.417zm5.333 0h1.167v-6.5H10.75z'
    />
  </svg>
);

export const Check = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M13.333 4 6 11.333 2.667 8'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const ChevronDown = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path d='m4 6 4 4 4-4' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
  </svg>
);

export const Clock = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 14' fill='none' aria-hidden {...props}>
    <path
      d='M6.788 0a6.788 6.788 0 1 1-.002 13.576A6.788 6.788 0 0 1 6.788 0m0 1.5a5.288 5.288 0 1 0 0 10.577 5.288 5.288 0 0 0 0-10.577m0 .915a.75.75 0 0 1 .75.75v3.16l2 1a.75.75 0 0 1-.67 1.341L6.451 7.459a.75.75 0 0 1-.415-.67V3.164a.75.75 0 0 1 .75-.75'
      fill='currentColor'
    />
  </svg>
);

export const Coins = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 14' fill='none' aria-hidden {...props}>
    <g stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round'>
      <path d='M4.667 8.167a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7m5.885-2.117a3.5 3.5 0 1 1-4.52 4.45' />
      <path d='M4.083 3.5h.584v2.333m5.081 2.264.408.414-1.645 1.645' />
    </g>
  </svg>
);

export const Copy = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M13.333 5.333H6.667c-.737 0-1.334.597-1.334 1.334v6.666c0 .737.597 1.334 1.334 1.334h6.666c.737 0 1.334-.597 1.334-1.334V6.667c0-.737-.597-1.334-1.334-1.334'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
    <path
      d='M2.667 10.667c-.734 0-1.334-.6-1.334-1.334V2.667c0-.734.6-1.334 1.334-1.334h6.666c.734 0 1.334.6 1.334 1.334'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const Eye = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 24 24' fill='none' aria-hidden {...props}>
    <path
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      strokeWidth='1.5'
      d='M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'
    />
    <path
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      strokeWidth='1.5'
      d='M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6'
    />
  </svg>
);

export const FileText = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 12 12' fill='none' aria-hidden {...props}>
    <path
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      d='M7.5 1H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3.5z'
    />
    <path
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      d='M7 1v2a1 1 0 0 0 1 1h2m-5 .5H4m4 2H4m4 2H4'
    />
  </svg>
);

export const Globe = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M10.27 14.1a6.5 6.5 0 0 0 3.67-3.45q-1.24.21-2.7.34-.31 1.83-.97 3.1M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m.48-1.52a7 7 0 0 1-.96 0H7.5a4 4 0 0 1-.84-1.32q-.38-.89-.63-2.08a40 40 0 0 0 3.92 0q-.25 1.2-.63 2.08a4 4 0 0 1-.84 1.31zm2.94-4.76q1.66-.15 2.95-.43a7 7 0 0 0 0-2.58q-1.3-.27-2.95-.43a18 18 0 0 1 0 3.44m-1.27-3.54a17 17 0 0 1 0 3.64 39 39 0 0 1-4.3 0 17 17 0 0 1 0-3.64 39 39 0 0 1 4.3 0m1.1-1.17q1.45.13 2.69.34a6.5 6.5 0 0 0-3.67-3.44q.65 1.26.98 3.1M8.48 1.5l.01.02q.41.37.84 1.31.38.89.63 2.08a40 40 0 0 0-3.92 0q.25-1.2.63-2.08a4 4 0 0 1 .85-1.32 7 7 0 0 1 .96 0m-2.75.4a6.5 6.5 0 0 0-3.67 3.44 29 29 0 0 1 2.7-.34q.31-1.83.97-3.1M4.58 6.28q-1.66.16-2.95.43a7 7 0 0 0 0 2.58q1.3.27 2.95.43a18 18 0 0 1 0-3.44m.17 4.71q-1.45-.12-2.69-.34a6.5 6.5 0 0 0 3.67 3.44q-.65-1.27-.98-3.1'
      fill='currentColor'
    />
  </svg>
);

export const Github = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 12 12' fill='none' aria-hidden {...props}>
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M6 .148a6 6 0 0 0-1.897 11.694c.3.055.41-.13.41-.289 0-.143-.005-.616-.008-1.117-1.669.363-2.021-.708-2.021-.708-.273-.694-.667-.878-.667-.878-.544-.373.042-.364.042-.364.602.042.919.618.919.618.535.917 1.403.652 1.746.498.054-.388.21-.652.381-.802-1.333-.152-2.734-.666-2.734-2.965 0-.655.235-1.19.619-1.61-.062-.152-.268-.762.058-1.589 0 0 .504-.16 1.65.615A5.8 5.8 0 0 1 6 3.049c.51.003 1.024.07 1.503.202 1.145-.776 1.649-.615 1.649-.615.326.827.12 1.437.059 1.588.384.42.617.956.617 1.611 0 2.305-1.403 2.812-2.74 2.96.215.186.407.552.407 1.111 0 .803-.006 1.45-.006 1.647 0 .16.107.347.412.288A6 6 0 0 0 6 .148'
      fill='currentColor'
    />
  </svg>
);

export const Info = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <g opacity='.5' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round'>
      <path d='M8 14.667A6.667 6.667 0 1 0 8 1.333a6.667 6.667 0 0 0 0 13.334m0-4V8m0-2.667h.007' />
    </g>
  </svg>
);

export const LogIn = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 14' fill='none' aria-hidden {...props}>
    <path
      d='M5.833 9.917 8.75 7 5.833 4.083M8.75 7h-7m7-5.25h2.333a1.167 1.167 0 0 1 1.167 1.167v8.166a1.167 1.167 0 0 1-1.167 1.167H8.75'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const Twitter = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 12 12' fill='none' aria-hidden {...props}>
    <path
      d='M9.45.577h1.841L7.27 5.17 12 11.424H8.297L5.395 7.633 2.08 11.424H.234l4.3-4.915L0 .577h3.797l2.62 3.465zm-.646 9.747h1.019L3.241 1.62H2.146z'
      fill='currentColor'
    />
  </svg>
);

export const Youtube = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 12 12' fill='none' aria-hidden {...props}>
    <path
      d='M11.749 3.093a1.51 1.51 0 0 0-1.061-1.068C9.752 1.773 6 1.773 6 1.773s-3.752 0-4.688.252A1.51 1.51 0 0 0 .25 3.093C0 4.035 0 6 0 6s0 1.965.251 2.907c.138.52.545.929 1.061 1.068.936.252 4.688.252 4.688.252s3.752 0 4.688-.252a1.51 1.51 0 0 0 1.061-1.068C12 7.965 12 6 12 6s0-1.965-.251-2.907M4.773 7.785v-3.57L7.909 6z'
      fill='currentColor'
    />
  </svg>
);

export const Discord = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 12 12' fill='none' aria-hidden {...props}>
    <path
      d='M10.159 2.185a10 10 0 0 0-2.443-.758.04.04 0 0 0-.04.019 7 7 0 0 0-.303.625 9.1 9.1 0 0 0-2.744 0 6 6 0 0 0-.308-.625.04.04 0 0 0-.04-.018 10 10 0 0 0-2.442.757.03.03 0 0 0-.016.014C.267 4.523-.16 6.789.05 9.029a.04.04 0 0 0 .015.027 10 10 0 0 0 2.997 1.515.04.04 0 0 0 .042-.014q.346-.473.613-.997c.01-.02 0-.045-.021-.053a6.6 6.6 0 0 1-.936-.446.04.04 0 0 1-.004-.064 5 5 0 0 0 .186-.146.04.04 0 0 1 .039-.005c1.964.897 4.09.897 6.03 0a.04.04 0 0 1 .04.005q.09.076.186.146a.04.04 0 0 1-.003.065q-.448.26-.937.445a.04.04 0 0 0-.02.053q.271.525.612.997c.01.013.027.019.042.014a9.9 9.9 0 0 0 3.001-1.514.04.04 0 0 0 .015-.027c.25-2.589-.418-4.837-1.773-6.83a.03.03 0 0 0-.015-.015M4.01 7.665c-.591 0-1.078-.543-1.078-1.209 0-.667.477-1.21 1.078-1.21.606 0 1.088.548 1.079 1.21 0 .667-.478 1.21-1.079 1.21m3.988 0c-.591 0-1.079-.543-1.079-1.209 0-.667.478-1.21 1.079-1.21.605 0 1.088.548 1.078 1.21 0 .667-.473 1.21-1.078 1.21'
      fill='currentColor'
    />
  </svg>
);

export const Telegram = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M8 0a7.999 7.999 0 1 1 0 15.998A7.999 7.999 0 0 1 8 0m3.271 4.815c-.3.006-.762.166-2.985 1.09q-1.166.486-4.665 2.01-.567.226-.595.441c-.035.277.364.364.864.527.408.133.959.288 1.244.294q.39.008.867-.32 3.264-2.204 3.375-2.231c.05-.011.119-.026.165.016s.043.12.038.141c-.039.17-2.087 2.031-2.204 2.154-.45.467-.963.753-.173 1.274.684.45 1.082.737 1.785 1.2.45.294.803.643 1.268.6.214-.019.434-.22.546-.82.265-1.416.786-4.487.906-5.752a1.4 1.4 0 0 0-.012-.314.35.35 0 0 0-.114-.217.53.53 0 0 0-.31-.093'
      fill='currentColor'
    />
  </svg>
);

export const Gem = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      fill='currentColor'
      d='M12.094 1.256c.214.026.41.145.53.328l2.667 4a1 1 0 0 1 .06.114l.015.039a.73.73 0 0 1-.005.541l-.016.033a1 1 0 0 1-.069.121l-.015.025-6.667 8.667q-.021.027-.046.053a1 1 0 0 1-.088.08l-.037.027a.7.7 0 0 1-.286.118q-.014.004-.029.006a.7.7 0 0 1-.217 0l-.029-.006a.7.7 0 0 1-.198-.065l-.031-.018-.066-.042-.02-.015a.8.8 0 0 1-.141-.138L.739 6.457l-.014-.02a1 1 0 0 1-.07-.122l-.02-.043a.8.8 0 0 1-.05-.226l-.001-.02V6l.004-.081q0-.013.004-.025a1 1 0 0 1 .04-.157l.015-.04a1 1 0 0 1 .063-.113l2.667-4 .055-.075a.75.75 0 0 1 .569-.26h8zM8 12.116 9.65 6.75H6.348zm-1.939-1.2L4.78 6.75H2.857zm3.878-.002 3.204-4.164H11.22zM2.734 5.25H4.87l1.25-2.5H4.402zm3.813 0h2.906l-1.25-2.5h-.406zm4.584 0h2.134L11.6 2.75H9.881zM2.01 2.01H2V2h.01z'
    />
  </svg>
);

export const List = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M2.007 11.25a.75.75 0 0 1 0 1.5H2a.75.75 0 0 1 0-1.5zm11.994 0a.75.75 0 0 1 0 1.5H5.334a.75.75 0 0 1 0-1.5zm-11.994-4a.75.75 0 0 1 0 1.5H2a.75.75 0 0 1 0-1.5zM14 7.25a.75.75 0 0 1 0 1.5H5.334a.75.75 0 0 1 0-1.5zm-11.994-4a.75.75 0 0 1 0 1.5H2a.75.75 0 0 1 0-1.5zM14 3.25a.75.75 0 0 1 0 1.5H5.334a.75.75 0 0 1 0-1.5zM2.011 2.01H2V2h.01z'
      fill='currentColor'
    />
  </svg>
);

export const Lock = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 20 20' fill='none' aria-hidden {...props}>
    <path
      d='M10 2.583a4.085 4.085 0 0 1 4.084 4.083v1.917h.583c1.15 0 2.083.933 2.083 2.083v4.667c0 1.15-.933 2.083-2.083 2.083H5.333a2.083 2.083 0 0 1-2.083-2.083v-4.667c0-1.15.933-2.083 2.083-2.083h.584V6.666A4.084 4.084 0 0 1 10 2.583m-4.667 7.5a.584.584 0 0 0-.583.583v4.667c0 .322.261.583.583.583h9.334c.322 0 .583-.26.583-.583v-4.667a.584.584 0 0 0-.583-.583zm4.667-6a2.584 2.584 0 0 0-2.583 2.583v1.917h5.167V6.666A2.584 2.584 0 0 0 10 4.083M2.01 2.01H2V2h.01z'
      fill='currentColor'
    />
  </svg>
);

export const Menu = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 20 16' fill='none' aria-hidden {...props}>
    <path
      d='M19.375 14.063a.626.626 0 0 1 0 1.25H.625a.625.625 0 1 1 0-1.25zm0-7.032a.626.626 0 0 1 0 1.25H.625a.625.625 0 1 1 0-1.25zm0-7.031a.625.625 0 0 1 0 1.25H.625a.625.625 0 1 1 0-1.25z'
      fill='currentColor'
    />
  </svg>
);

export const Plus = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 14' fill='none' aria-hidden {...props}>
    <path
      d='M6.624 1.207a.75.75 0 0 1 .75.75v3.917h3.916a.75.75 0 1 1 0 1.5H7.374v3.916a.75.75 0 1 1-1.5 0V7.374H1.957a.75.75 0 0 1 0-1.5h3.917V1.957a.75.75 0 0 1 .75-.75'
      fill='currentColor'
    />
  </svg>
);

export const Proposals = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 14' fill='none' aria-hidden {...props}>
    <path
      fill='currentColor'
      d='M10.75 0a2.084 2.084 0 0 1 2.083 2.083v7.25h.584a1.42 1.42 0 0 1 1.416 1.417v.667A2.084 2.084 0 0 1 12.75 13.5h-8a2.083 2.083 0 0 1-2.083-2.083V4.833h-1.25a1.417 1.417 0 0 1-1.41-1.276L0 3.417V2.083A2.084 2.084 0 0 1 2.083 0zM4.082 1.5q.084.283.085.583v9.334a.583.583 0 0 0 1.166 0v-.667A1.42 1.42 0 0 1 6.75 9.333h4.583v-7.25a.584.584 0 0 0-.583-.583zm2.751 9.917q-.002.3-.084.583h6.001a.584.584 0 0 0 .583-.583v-.584h-6.5zM9.416 6a.75.75 0 0 1 0 1.5H6.083a.75.75 0 1 1 0-1.5zm0-2.666a.75.75 0 0 1 0 1.5H6.083a.75.75 0 0 1 0-1.5zM2.083 1.5a.584.584 0 0 0-.583.583v1.25h1.167v-1.25a.585.585 0 0 0-.584-.583'
    />
  </svg>
);

export const ScrollText = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 14' fill='none' aria-hidden {...props}>
    <path
      d='M10.75 0a2.084 2.084 0 0 1 2.083 2.083v7.25h.584a1.42 1.42 0 0 1 1.416 1.417v.667A2.084 2.084 0 0 1 12.75 13.5h-8a2.083 2.083 0 0 1-2.083-2.083V4.833h-1.25a1.417 1.417 0 0 1-1.41-1.276L0 3.417V2.083A2.084 2.084 0 0 1 2.083 0zM4.082 1.5q.084.283.085.583v9.334a.583.583 0 0 0 1.166 0v-.667A1.42 1.42 0 0 1 6.75 9.333h4.583v-7.25a.584.584 0 0 0-.583-.583zm2.751 9.917q-.002.3-.084.583h6.001a.584.584 0 0 0 .583-.583v-.584h-6.5zM9.416 6a.75.75 0 0 1 0 1.5H6.083a.75.75 0 1 1 0-1.5zm0-2.666a.75.75 0 0 1 0 1.5H6.083a.75.75 0 0 1 0-1.5zM2.083 1.5a.584.584 0 0 0-.583.583v1.25h1.167v-1.25a.585.585 0 0 0-.584-.583'
      fill='currentColor'
    />
  </svg>
);

export const Search = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 15' fill='none' aria-hidden {...props}>
    <path
      d='M7.333 1.25a6.084 6.084 0 0 1 6.084 6.083 6.05 6.05 0 0 1-1.286 3.737l2.4 2.4a.75.75 0 0 1-1.061 1.06l-2.4-2.4a6.06 6.06 0 0 1-3.737 1.287 6.084 6.084 0 0 1 0-12.167m0 1.5a4.583 4.583 0 1 0 0 9.167 4.583 4.583 0 0 0 0-9.167M.01.01H0V0h.01z'
      fill='currentColor'
    />
  </svg>
);

export const SquareArrowOutUpRight = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M14 8.667v4A1.334 1.334 0 0 1 12.667 14H3.333A1.334 1.334 0 0 1 2 12.667V3.333A1.333 1.333 0 0 1 3.333 2h4M14 2 8 8m2-6h4v4'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const SquareDashedMousePointer = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 15 15' fill='none' aria-hidden {...props}>
    <path
      d='M7.02 6.001c.154-.009.31.016.455.073l6 2.333h.002c.156.061.297.158.409.281l.102.133.08.147a1.082 1.082 0 0 1-.663 1.482v.001l-2.257.7-.697 2.253v.001a1.084 1.084 0 0 1-2.044.072v-.001l-2.334-6 .001-.001a1.1 1.1 0 0 1-.053-.612l.043-.152a1.08 1.08 0 0 1 .8-.69zM.75 10.667a.75.75 0 0 1 .75.75.584.584 0 0 0 .583.583.75.75 0 0 1 0 1.5A2.083 2.083 0 0 1 0 11.417a.75.75 0 0 1 .75-.75M6.083 12a.75.75 0 0 1 0 1.5H4.75a.75.75 0 0 1 0-1.5zm3.288-.182.358-1.153.061-.161q.107-.237.291-.422l.129-.114a1.4 1.4 0 0 1 .454-.238l1.155-.358-4.005-1.558zM.75 7.333a.75.75 0 0 1 .75.75v.667a.75.75 0 0 1-1.5 0v-.667a.75.75 0 0 1 .75-.75M12.75 4a.75.75 0 0 1 .75.75v1.333a.75.75 0 0 1-1.5 0V4.75a.75.75 0 0 1 .75-.75m-12 0a.75.75 0 0 1 .75.75v.667a.75.75 0 0 1-1.5 0V4.75A.75.75 0 0 1 .75 4m1.333-4a.75.75 0 0 1 0 1.5.583.583 0 0 0-.583.583.75.75 0 0 1-1.5 0A2.083 2.083 0 0 1 2.083 0m9.334 0A2.084 2.084 0 0 1 13.5 2.083a.75.75 0 0 1-1.5 0 .584.584 0 0 0-.583-.583.75.75 0 0 1 0-1.5m-6 0a.75.75 0 0 1 0 1.5H4.75a.75.75 0 0 1 0-1.5zM8.75 0a.75.75 0 0 1 0 1.5h-.667a.75.75 0 0 1 0-1.5z'
      fill='currentColor'
    />
  </svg>
);

export const TrendingDown = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 13' fill='none' aria-hidden {...props}>
    <path
      d='M.22 2.51a.75.75 0 0 1 1.06 0l3.394 3.393 2.49-2.488.056-.05a.75.75 0 0 1 1.004.05l3.852 3.853V5.455a.75.75 0 0 1 1.5 0v3.623a.7.7 0 0 1-.038.22q-.009.034-.02.067l-.002.005a.7.7 0 0 1-.15.226l-.021.021a.7.7 0 0 1-.155.112l-.08.042-.036.01a.7.7 0 0 1-.248.047H9.203a.75.75 0 0 1 0-1.5h1.812L7.693 5.006l-2.488 2.49a.75.75 0 0 1-1.06 0L.22 3.57a.75.75 0 0 1 0-1.06'
      fill='currentColor'
    />
  </svg>
);

export const TrendingUp = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 14 8' fill='none' aria-hidden {...props}>
    <path
      d='M12.826 0a.7.7 0 0 1 .241.043l.042.013q.042.018.08.042a.75.75 0 0 1 .243.213 1 1 0 0 1 .086.152q.01.027.017.056c.024.073.041.15.041.231v3.623a.751.751 0 0 1-1.5 0V2.56L8.224 6.412a.75.75 0 0 1-1.06 0l-2.49-2.488L1.28 7.318a.75.75 0 0 1-1.06-1.06l3.925-3.925.056-.052a.75.75 0 0 1 1.004.052l2.488 2.488L11.015 1.5H9.203a.75.75 0 0 1 0-1.5z'
      fill='currentColor'
    />
  </svg>
);

export const Wallet = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path
      d='M12 1.25c.329 0 .645.115.898.321l.104.094.094.104c.206.252.321.57.321.898v1.254c.299.018.584.127.814.316l.104.095.094.104c.206.252.32.568.321.897v2.133q.076.048.148.105l.104.094.094.104c.206.252.321.57.321.898V10a1.42 1.42 0 0 1-.667 1.2v2.133a1.42 1.42 0 0 1-1.417 1.417h-10a2.083 2.083 0 0 1-2.083-2.084V3.333A2.083 2.083 0 0 1 3.333 1.25zM2.75 12.666a.585.585 0 0 0 .583.584h9.917v-1.833H12a2.084 2.084 0 0 1 0-4.167h1.25V5.417H3.333q-.3-.001-.583-.085zM12 8.75a.583.583 0 0 0 0 1.167h1.917V8.75zm-8.667-6a.583.583 0 0 0 0 1.167h8.584V2.75z'
      fill='currentColor'
    />
  </svg>
);

export const X = (props: IconProps) => (
  <svg xmlns='http://www.w3.org/2000/svg' width={24} height={24} viewBox='0 0 16 16' fill='none' aria-hidden {...props}>
    <path d='m12 4-8 8m0-8 8 8' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
  </svg>
);
