import { cn } from "@/lib/utils";
import { big } from "./venueStyles";

/** A centred message on the venue screen. */
export function Centered({
  title,
  children,
}: Readonly<{ title: string; children?: React.ReactNode }>) {
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <h1 className={cn(big, "max-w-[24ch] text-[clamp(2rem,min(4.5vw,7.2vh),3.8rem)]")}>
        {title}
      </h1>
      {children && (
        <p className="max-w-[50ch] text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted)">
          {children}
        </p>
      )}
    </div>
  );
}
