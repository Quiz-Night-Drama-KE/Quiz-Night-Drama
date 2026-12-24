import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadResults } from "./DownloadResults";

const exportNightResults = vi.fn();
const saveResults = vi.fn();
vi.mock("@/features/nights/export/exportActions", () => ({ exportNightResults: (ids: string[]) => exportNightResults(ids) }));
vi.mock("@/features/nights/export/exportFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/nights/export/exportFiles")>()),
  saveResults: (sheets: unknown, format: string) => saveResults(sheets, format),
}));

const NIGHT = "11111111-1111-4111-8111-111111111111";

describe("DownloadResults", () => {
  beforeEach(() => {
    exportNightResults.mockReset().mockResolvedValue({ sheets: [{ id: NIGHT }] });
    saveResults.mockReset().mockResolvedValue(undefined);
  });

  it("says there are no team results for a night without teams", () => {
    render(<DownloadResults nightId={NIGHT} hasTeamResults={false} />);
    expect(screen.getByText("No team results to download.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Download results/ })).not.toBeInTheDocument();
  });

  it("offers Excel and both CSVs and saves the chosen format", async () => {
    const user = userEvent.setup();
    render(<DownloadResults nightId={NIGHT} hasTeamResults />);
    await user.click(screen.getByRole("button", { name: /Download results/ }));
    expect(await screen.findByRole("menuitem", { name: "Excel (all sheets)" })).toBeInTheDocument();
    expect(await screen.findByRole("menuitem", { name: "CSV (MyQuiz layout)" })).toBeInTheDocument();
    await user.click(await screen.findByRole("menuitem", { name: "CSV (standings by round)" }));
    await waitFor(() => expect(saveResults).toHaveBeenCalledWith([{ id: NIGHT }], "csvStandings"));
    expect(exportNightResults).toHaveBeenCalledWith([NIGHT]);
  });

  it("shows the error when the results can't be loaded", async () => {
    exportNightResults.mockResolvedValue({ error: "Those nights have no results to export." });
    const user = userEvent.setup();
    render(<DownloadResults nightId={NIGHT} hasTeamResults />);
    await user.click(screen.getByRole("button", { name: /Download results/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Excel (all sheets)" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("no results");
    expect(saveResults).not.toHaveBeenCalled();
  });
});
