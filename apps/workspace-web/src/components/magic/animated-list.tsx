"use client";

import { Children, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function AnimatedList({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <ul className="divide-y divide-line">
      <AnimatePresence initial={false}>
        {Children.toArray(children).map((c, i) => (
          <motion.li
            key={i}
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {c}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
