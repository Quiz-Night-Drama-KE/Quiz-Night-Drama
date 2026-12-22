import { LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = {
  isPending: boolean;
  pendingLabel: string;
  /** False while the "I am human" check is still running, so the form can't be sent without it. */
  captchaReady?: boolean;
  /** True when the check failed and needs Try again: the button waits without a spinner. */
  captchaFailed?: boolean;
  children: React.ReactNode;
};

export function SubmitButton({ isPending, pendingLabel, captchaReady = true, captchaFailed = false, children }: Readonly<SubmitButtonProps>) {
  const waitingLabel = isPending ? pendingLabel : captchaReady || captchaFailed ? null : "Checking you’re human…";
  return (
    <Button type="submit" disabled={waitingLabel !== null || (captchaFailed && !captchaReady)} aria-live="polite">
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
