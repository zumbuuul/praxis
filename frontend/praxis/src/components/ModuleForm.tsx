import type { ReactNode } from "react";
import { Link } from "react-router";

type ModuleFormProps = {
  title: string;
  action: string;
  children: ReactNode;
  cancelTo?: string;
  pending?: boolean;
  onSubmit?: (data: FormData) => void;
};

export function ModuleForm({
  title,
  action,
  children,
  cancelTo,
  pending = false,
  onSubmit,
}: ModuleFormProps) {
  return (
    <form
      className="work-panel max-w-5xl"
      autoComplete="off"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(new FormData(event.currentTarget));
      }}
    >
      <h2 className="panel-bar px-4 py-3 text-base font-semibold sm:px-5">
        {title}
      </h2>

      <div className="grid gap-x-4 gap-y-4 p-4 sm:grid-cols-2 sm:p-5">
        {children}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-panel px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          {cancelTo && (
            <Link to={cancelTo} className="aero-button">
              Otkaži
            </Link>
          )}
          <button
            type="submit"
            disabled={!onSubmit || pending}
            className="aero-button aero-button--primary"
          >
            {action}
          </button>
        </div>
      </div>
    </form>
  );
}

export function Field({
  id,
  label,
  children,
  wide,
  optional,
}: {
  id: string;
  label: string;
  children: ReactNode;
  wide?: boolean;
  optional?: boolean;
}) {
  return (
    <div
      className={
        wide
          ? "grid content-start gap-1.5 sm:col-span-2"
          : "grid content-start gap-1.5"
      }
    >
      <label htmlFor={id} className="font-semibold">
        {label}
        {optional && (
          <span className="ml-1.5 text-xs font-normal text-muted">
            (opciono)
          </span>
        )}
      </label>
      {children}
    </div>
  );
}
