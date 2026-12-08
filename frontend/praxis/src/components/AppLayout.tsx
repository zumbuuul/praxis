import { Cross } from "lucide-react";
import { Link, Outlet } from "react-router";

export function AppLayout() {
  return (
    <div className="mx-auto max-w-[105rem] px-2.5 py-3 sm:px-4 sm:py-5 lg:px-6 lg:py-7">
      <a
        href="#glavni-sadrzaj"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:rounded-control focus:bg-surface focus:p-2"
      >
        Pređi na glavni sadržaj
      </a>

      <div className="aero-window p-0.5 sm:p-1">
        <header className="aero-titlebar flex min-h-14 items-center justify-between gap-3 rounded-t-control px-3 sm:px-4">
          <Link to="/" className="flex items-center gap-2.5 rounded-control">
            <span className="aero-logo grid size-9 shrink-0 place-items-center rounded-[7px] border border-brand/60 text-white">
              <Cross size={20} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-semibold tracking-tight text-brand-strong">
                Praxis
              </span>
              <span className="text-xs text-muted">
                Ambulantni informacioni sistem
              </span>
            </span>
          </Link>
        </header>

        <main
          id="glavni-sadrzaj"
          tabIndex={-1}
          className="min-w-0 overflow-hidden rounded-b-control border border-control-line/65 bg-linear-to-b from-panel to-[#eaf4f8] md:min-h-[35rem] lg:min-h-[40rem]"
        >
          <Outlet />
        </main>
      </div>

      <svg
        className="pointer-events-none absolute"
        width="0"
        height="0"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="praxis-image-refraction"
            x="-10%"
            y="-20%"
            width="120%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.028"
              numOctaves={1}
              seed={5}
              result="ripples"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="ripples"
              scale={24}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    </div>
  );
}
