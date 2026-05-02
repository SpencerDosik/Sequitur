"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface DisclosureBlockProps {
  label: string;
  children: React.ReactNode;
}

export function DisclosureBlock({ label, children }: DisclosureBlockProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        className="font-mono text-xs text-ink-secondary tracking-tracked hover:text-ink transition-colors"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide" : label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="mt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
