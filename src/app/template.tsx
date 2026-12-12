import type { ReactNode } from "react";

/** Editorial page transition: subtle, non-blocking rise on navigation without hiding content. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
