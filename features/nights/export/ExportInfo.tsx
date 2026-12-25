import { Button } from "@/components/ui/button";
import { InfoIcon } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popovers/popover";

/** What exporting covers, behind an info icon so the bar stays one line. Opens on hover on laptops, and on tap or Enter elsewhere. */
export function ExportInfo() {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="About exporting results"
          />
        }
      >
        <InfoIcon aria-hidden className="text-ink-600" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <PopoverDescription className="grid gap-2 text-ink-900">
          <span>Only past nights have results to export.</span>
          <span>
            Both have each team’s place, points per round, total and every answer they gave.
          </span>
          <span>
            Excel saves one file with a Results and a Questions sheet per night. CSV saves one file per night, so your browser may ask to allow several downloads.
          </span>
          <span>Files have team names only, no emails or device details.</span>
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}
