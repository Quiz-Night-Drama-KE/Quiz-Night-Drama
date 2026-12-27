import { cn } from "@/lib/utils";
import { DiamondMark } from "./DiamondMark";
import styles from "./diamondLoader.module.css";

type DiamondLoaderProps = {
  /** What's loading, shown under the diamond and read out by screen readers. */
  label: string;
  tone?: "gradient" | "current";
  className?: string;
};

/** A whole-screen wait: the logo's diamond, its panels lighting up in turn, over a line saying what's happening. */
export function DiamondLoader({ label, tone = "gradient", className }: Readonly<DiamondLoaderProps>) {
  return (
    <div role="status" className={cn("grid justify-items-center gap-3 text-center", className)}>
      <DiamondMark tone={tone} panelClassName={styles.panel} className="size-16" />
      <p>{label}</p>
    </div>
  );
}
