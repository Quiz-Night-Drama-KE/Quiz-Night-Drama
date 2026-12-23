import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { checkinFor, checkinTally } from "@/lib/live/checkins";
import { CheckinStrip } from "./CheckinStrip";

describe("CheckinStrip", () => {
  it("shows the break's check-in with how many teams picked each answer", () => {
    const tally = checkinTally(checkinFor("game-1", 0), [3, 0, 1, 2]);
    render(<CheckinStrip checkin={tally} />);
    const strip = screen.getByRole("region", { name: "Check-in" });
    expect(strip).toHaveTextContent(tally.question);
    expect(strip).toHaveTextContent(`${tally.answers[0].text}3 of 6`);
    expect(strip).toHaveTextContent(`${tally.answers[2].text}1 of 6`);
  });
});
