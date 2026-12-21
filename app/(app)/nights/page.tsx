import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { QuizNightBrowser } from "@/features/nights/list/QuizNightBrowser";
import { getRunningGame } from "@/features/live/queries";
import { listDraftNights, listPlayedNights, listVenues } from "@/features/nights/queries";
import { SetupChecklist } from "@/features/onboarding/SetupChecklist";
import { getSetupProgress, rememberSetupComplete } from "@/features/onboarding/queries";
import { isSetupComplete, shouldShowChecklist } from "@/features/onboarding/setup";
import { manageableRoles } from "@/lib/account/members";
import { getHost } from "@/lib/auth/host";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";

/** AI drafting and checks (with web search) can take minutes; Vercel allows up to 300 seconds. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Nights – Quiz Night Drama" };

/** Every quiz night in one list: upcoming (drafts), live and past, whether run in the app or imported. */
async function Nights() {
  const [drafts, played, game] = await Promise.all([listDraftNights(), listPlayedNights(), getRunningGame()]);
  const nights = [...drafts, ...played];
  if (!nights.length) {
    return (
      <>
        <EmptyState title="No quiz nights yet" icon={EmptyLibraryIcon}>
          Start a new quiz night from Create: add its details, build rounds from your past questions (or with AI), review them, then go live from its card.
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <QuizNightBrowser nights={nights} liveGameTitle={game?.title ?? null} />
    </>
  );
}

/** The setup checklist, until every step is done or the host hides it. */
async function Setup() {
  const [progress, host] = await Promise.all([getSetupProgress(), getHost()]);
  if (!progress || !host) return null;
  // All four done: remember it, so the new-user guide never comes back.
  if (isSetupComplete(progress.state)) {
    if (!progress.isDismissed) await rememberSetupComplete().catch(() => undefined);
    return null;
  }
  if (!shouldShowChecklist(progress)) return null;
  return <SetupChecklist state={progress.state} venues={await listVenues()} canInvite={manageableRoles(host.role).length > 0} userId={host.userId} />;
}

export default function NightsPage() {
  return (
    <>
      <PageHeader
        title="Nights"
        description="Every quiz night: coming up, live and past."
      />
      <Suspense>
        <Setup />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <Nights />
      </Suspense>
    </>
  );
}
