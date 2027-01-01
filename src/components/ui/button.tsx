import { clsx } from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "dark" | "success";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-2xl font-bold whitespace-nowrap select-none transition duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-gradient-to-b from-brand-500 to-brand-700 text-white shadow-glow hover:from-brand-600 hover:to-brand-800",
  secondary: "bg-brand-50 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100",
  outline: "bg-white text-ink ring-1 ring-stone-300 shadow-sm hover:bg-stone-50 hover:ring-stone-400",
  ghost: "text-stone-700 hover:bg-stone-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  dark: "bg-ink text-white shadow-sm hover:bg-stone-800",
  success: "bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-[0_10px_24px_-12px_rgb(5_150_105/0.7)] hover:from-emerald-600 hover:to-emerald-800",
};

// Touch targets are 48px on phones, which is what thumbs and older fingers need.
const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-base",
  lg: "h-14 px-6 text-lg",
};

export function buttonClasses(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}): string {
  return clsx(
    base,
    variants[options.variant ?? "primary"],
    sizes[options.size ?? "md"],
    options.block && "w-full",
    options.className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  pending?: boolean;
  icon?: ReactNode;
};

export function Button({ variant, size, block, pending, icon, className, children, disabled, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClasses({ variant, size, block, className })}
      {...props}
    >
      {pending ? <Spinner /> : icon}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant,
  size,
  block,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClasses({ variant, size, block, className })}>
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx("inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}
