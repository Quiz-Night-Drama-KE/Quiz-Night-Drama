import { LockIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = { disabled?: boolean; onClick?: () => void; type?: "button" | "submit"; className?: string };

export function LockItIn({ disabled = false, onClick, type = "button", className }: Readonly<Props>) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Button type={type} size="lg" className="w-full" disabled={disabled} onClick={onClick}>
        <LockIcon aria-hidden /> Lock it in
      </Button>
      <p className="text-center text-sm text-ink-900">You can’t change it after.</p>
    </div>
  );
}
