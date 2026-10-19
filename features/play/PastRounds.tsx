import type { PlayerView } from "@/lib/live/playerView";
import { flagMark } from "./actions";
import { MarkedItem } from "./MarkedItem";

type Props = { marked: PlayerView["marked"]; refresh: () => Promise<void> };

/** The "Past rounds" tab: each marked round with its score and per-question marks. */
export function PastRounds({ marked, refresh }: Readonly<Props>) {
  if (!marked.length) return <p className="text-ink-600">Marked rounds appear here.</p>;
  const flag = async (questionId: string, note: string) => {
    const result = await flagMark(questionId, note);
    if (!result.error) await refresh();
    return result.error;
  };
  return marked.map((round) => (
    <section key={round.number} className="grid gap-2">
      <h2 className="flex items-center justify-between font-bold">
        <span>
          Round {round.number + 1}: {round.topic}
        </span>
        <span>
          {round.score} / {round.total}
        </span>
      </h2>
      <ol className="grid gap-2">
        {round.questions.map((item) => (
          <MarkedItem key={item.id} item={item} onFlag={(note) => flag(item.id, note)} />
        ))}
      </ol>
    </section>
  ));
}
