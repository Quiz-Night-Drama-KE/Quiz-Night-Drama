import { Notice } from "@/components/ui/feedback/notice";

/** A problem with the whole form rather than one field. */
export function FormMessage({ children }: Readonly<{ children?: React.ReactNode }>) {
  if (!children) {
    return null;
  }
  return (
    <Notice tone="danger" role="alert">
      {children}
    </Notice>
  );
}
