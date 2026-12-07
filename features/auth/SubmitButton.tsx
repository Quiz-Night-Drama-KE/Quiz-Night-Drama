import { LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = {
  isPending: boolean;
  pendingLabel: string;
  /** False while the "I am human" check is still running, so the form can't be sent without it. */
  captchaReady?: boolean;
  children: React.ReactNode;
};

export function SubmitButton({ isPending, pendingLabel, captchaReady = true, children }: Readonly<SubmitButtonProps>) {
  const waitingLabel = isPending ? pendingLabel : captchaReady ? null : "Checking you’re human…";
  return (
    <Button type="submit" disabled={waitingLabel !== null} aria-live="polite">
      {waitingLabel ? (
        <>
          <LoaderCircleIcon aria-hidden className="animate-spin" />
          {waitingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
