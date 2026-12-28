import { Notice } from "@/components/ui/feedback/notice";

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
