"use client";

import Link from "next/link";
import { PlusIcon, UploadIcon, UsersIcon, type AppIcon } from "@/components/icons";
import { ImportDialog } from "@/features/import/ImportDialog";
import type { VenueOption } from "@/lib/venues/options";
import { NewNightDialog } from "./NewNightDialog";

const CARD =
  "group grid h-full w-full content-start gap-2 rounded-lg border border-ink-200 bg-white p-5 text-left text-ink-900 transition-colors hover:border-indigo-700 hover:bg-ink-50 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)";

function CardBody({ icon: Icon, title, children }: Readonly<{ icon: AppIcon; title: string; children: React.ReactNode }>) {
  return (
    <>
      <span aria-hidden className="grid size-10 place-items-center rounded-full bg-indigo-50 text-indigo-700">
        <Icon className="size-5" />
      </span>
      <span className="font-display text-lg leading-tight font-extrabold">{title}</span>
      <span className="text-ink-600">{children}</span>
    </>
  );
}

/** What a new organization sees on Plan before it has any nights: bring in old quizzes, plan a night, invite the team. */
export function FirstRunPanel({ venues }: Readonly<{ venues: VenueOption[] }>) {
  return (
    <section aria-labelledby="first-run-heading" className="grid gap-4">
      <div>
        <h2 id="first-run-heading" className="font-display text-xl font-extrabold">
          Get started
        </h2>
        <p className="text-ink-600">Bring in the quizzes you’ve already run, so you can reuse their questions when you plan.</p>
      </div>
      <ul className="grid gap-3 min-[860px]:grid-cols-3">
        <li>
          <ImportDialog
            renderTrigger={(open) => (
              <button type="button" className={CARD} onClick={open}>
                <CardBody icon={UploadIcon} title="Import past quizzes">
                  Upload .csv, .xlsx or .xls files from MyQuiz or your own spreadsheets.
                </CardBody>
              </button>
            )}
          />
        </li>
        <li>
          <NewNightDialog
            venues={venues}
            renderTrigger={(open) => (
              <button type="button" className={CARD} onClick={open}>
                <CardBody icon={PlusIcon} title="Plan your first night">
                  Add its details, then build rounds from your questions.
                </CardBody>
              </button>
            )}
          />
        </li>
        <li>
          <Link href="/users" className={CARD}>
            <CardBody icon={UsersIcon} title="Invite your team">
              Add the hosts and admins who plan and run your nights.
            </CardBody>
          </Link>
        </li>
      </ul>
    </section>
  );
}
