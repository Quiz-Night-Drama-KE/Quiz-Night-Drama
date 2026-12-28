import { LoaderCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = {
  isPending: boolean;
  pendingLabel: string;
  captchaReady?: boolean;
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
