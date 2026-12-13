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
