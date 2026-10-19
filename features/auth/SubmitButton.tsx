import { LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = { isPending: boolean; pendingLabel: string; children: React.ReactNode };

export function SubmitButton({ isPending, pendingLabel, children }: Readonly<SubmitButtonProps>) {
  return (
    <Button type="submit" size="lg" disabled={isPending} aria-live="polite">
      {isPending ? (
        <>
          <LoaderCircleIcon aria-hidden className="animate-spin" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
