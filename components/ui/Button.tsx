"use client";

import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  const base =
    "font-mono uppercase tracking-tracked text-xs px-5 py-3 rounded transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-oxblood";
  const variants = {
    primary:
      "bg-ink text-bone hover:bg-oxblood disabled:opacity-50 disabled:cursor-not-allowed",
    secondary:
      "bg-transparent text-ink-secondary border border-[rgba(26,22,18,0.15)] hover:text-ink hover:border-ink",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
