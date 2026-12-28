import { SplashLogo } from "@/components/brand/SplashLogo";

export function VenueLoading() {
  return (
    <div role="status">
      <SplashLogo className="text-[8vh]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
