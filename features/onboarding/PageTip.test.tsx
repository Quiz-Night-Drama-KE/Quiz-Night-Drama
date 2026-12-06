import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { resetDismissalsForTests } from "./dismissals";
import { PageTip } from "./PageTip";

beforeEach(() => {
  localStorage.clear();
  resetDismissalsForTests();
});

describe("PageTip", () => {
  it("shows once, and Got it closes it for good", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PageTip id="venues" title="At the venue">Open the venue screen on the TV.</PageTip>);
    expect(await screen.findByText("At the venue")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(screen.queryByText("At the venue")).not.toBeInTheDocument();

    unmount();
    render(<PageTip id="venues" title="At the venue">Open the venue screen on the TV.</PageTip>);
    expect(screen.queryByText("At the venue")).not.toBeInTheDocument();
  });

  it("closing one tip leaves the others", async () => {
    const user = userEvent.setup();
    render(
      <>
        <PageTip id="venues" title="At the venue">One</PageTip>
        <PageTip id="questions" title="Your question bank">Two</PageTip>
      </>,
    );
    await user.click((await screen.findAllByRole("button", { name: "Got it" }))[0]);
    expect(screen.queryByText("At the venue")).not.toBeInTheDocument();
    expect(screen.getByText("Your question bank")).toBeInTheDocument();
  });
});
