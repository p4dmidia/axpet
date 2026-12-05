"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const base =
      "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all duration-150 active:scale-[0.98] hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 cursor-pointer";

    const variants = {
      primary:
        "bg-brand-orange-gradient text-white shadow-[0_6px_18px_-4px_rgba(255,122,0,0.45)] hover:shadow-[0_10px_24px_-4px_rgba(255,122,0,0.55)]",
      secondary:
        "bg-[#5B1A7E] text-white shadow-[0_6px_18px_-4px_rgba(91,26,126,0.35)] hover:bg-[#3D0F57]",
      outline:
        "border-2 border-[#5B1A7E] text-[#5B1A7E] bg-white hover:bg-[#EFE6F7]",
      ghost: "text-[#5B1A7E] hover:bg-[#EFE6F7]",
      danger: "bg-[#E5484D] text-white hover:bg-[#cc383d]",
    };

    const sizes = {
      sm: "h-9 px-4 text-sm",
      md: "h-11 px-6 text-base",
      lg: "h-12 px-7 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
