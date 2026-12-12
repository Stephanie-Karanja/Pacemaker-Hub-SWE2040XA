import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import logo from "@/assets/pacemaker_logo.jpg.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ size = 160, className }: { size?: number; className?: string }) {
  return (
    <img
      src={logo.url}
      alt="Pacemaker International logo"
      width={size}
      height={size}
      fetchPriority="high"
      className={cn("mx-auto object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}

/** Phone-width column every screen sits in. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto min-h-screen w-full max-w-md bg-background px-6 pb-10 pt-4", className)}>{children}</div>;
}

export function BackBar({ to }: { to?: string }) {
  const router = useRouter();
  return (
    <div className="-ml-2 mb-2 h-10">
      {to ? (
        <Link to={to} aria-label="Back" className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted">
          <ArrowLeft className="size-5" />
        </Link>
      ) : (
        <button type="button" aria-label="Back" onClick={() => router.history.back()} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted">
          <ArrowLeft className="size-5" />
        </button>
      )}
    </div>
  );
}

export function Title({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      {icon && <span className="text-primary [&_svg]:size-9">{icon}</span>}
      <h1 className="text-[22px] font-bold leading-tight">{children}</h1>
    </div>
  );
}

export function Field({ label, children, error }: { label: string; children: ReactNode; error?: string | undefined }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold uppercase tracking-wide">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-primary">{error}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-sm bg-input px-3 py-3 text-[15px] outline-hidden ring-primary placeholder:text-muted-foreground focus:ring-[1.5px] disabled:opacity-60";

export function RedButton({ children, loading, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-primary text-base font-bold text-primary-foreground transition hover:brightness-95 disabled:opacity-60",
        className,
      )}
    >
      {loading ? <Loader2 className="size-5 animate-spin" /> : children}
    </button>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <Loader2 className="size-7 animate-spin text-primary" />
    </div>
  );
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[15px] text-muted-foreground", className)}>{children}</p>;
}
