import { cn } from "@/lib/utils";

const SIZES = {
  /** Signed-in app header: a little quieter, so the navigation leads. */
  sm: "text-[1.3rem] min-[860px]:text-[1.5rem]",
  /** App header. */
  md: "text-[1.5rem] min-[860px]:text-[1.8rem]",
  /** Sign-in brand panel: header size on phones, larger beside the form. */
  lg: "text-[1.5rem] min-[860px]:text-[2.4rem]",
};

/** "Quiz Night Drama" in Bagel Fat One: pink, a thick ink outline and a solid ink drop. No symbol. */
export function Wordmark({ size = "md", className }: Readonly<{ size?: keyof typeof SIZES; className?: string }>) {
  return <span className={cn("wordmark", SIZES[size], className)}>Quiz Night Drama</span>;
}
