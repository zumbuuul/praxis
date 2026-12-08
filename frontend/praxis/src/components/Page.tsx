import { useEffect } from "react";
import type { ReactNode } from "react";

export function Page({
  title,
  context,
  children,
}: {
  title: string;
  context?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} · Praxis`;
  }, [title]);

  return (
    <>
      <div className="page-masthead">
        <div className="page-masthead__lens" aria-hidden="true">
          <div className="page-masthead__art" />
        </div>
        <div className="page-masthead__glass">
          {context && <div className="min-w-0 text-xs sm:text-sm">{context}</div>}
          <h1 className="text-2xl font-semibold leading-tight tracking-tight text-brand-strong sm:text-3xl lg:text-[2.4rem]">
            {title}
          </h1>
        </div>
      </div>

      <div className="px-3 py-4 sm:p-6 lg:px-8">{children}</div>
    </>
  );
}
