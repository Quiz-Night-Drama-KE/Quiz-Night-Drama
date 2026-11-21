import { CheckIcon } from "@/components/icons";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type CheckEmailProps = { title: string; children: React.ReactNode; footnote?: React.ReactNode };

export function CheckEmail({ title, children, footnote }: Readonly<CheckEmailProps>) {
  return (
    <div className="grid gap-5">
      <span className="grid size-14 place-items-center rounded-full bg-success-bg text-success">
        <CheckIcon aria-hidden className="size-6" />
      </span>
      <div className="grid gap-1.5">
        <h2
          tabIndex={-1}
          className="font-display text-[2rem] font-extrabold tracking-[-0.02em]"
        >
          {title}
        </h2>
        <p className="text-ink-600">{children}</p>
      </div>
      <Link href="/login" className={buttonVariants({ size: "lg" })}>
        Back to login
      </Link>
      {footnote && <p className="text-sm text-ink-600">{footnote}</p>}
    </div>
  );
}
