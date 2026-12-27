import { SplashLogo } from "@/components/brand/SplashLogo";

/** The venue screen while the game loads: the landing page's splash logo, sized for the TV. */
export function VenueLoading() {
  return (
    <div role="status">
      <SplashLogo className="text-[8vh]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
