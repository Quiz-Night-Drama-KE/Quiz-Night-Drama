import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CreatableCombobox } from "./creatable-combobox";

function Topic({ onCreate = vi.fn() }: Readonly<{ onCreate?: (value: string) => void }>) {
  const [value, setValue] = useState("");
  const [created, setCreated] = useState<string[]>([]);
  return (
    <form aria-label="Round">
      <label htmlFor="topic">Topic</label>
      <CreatableCombobox
        id="topic"
        name="topic"
        options={["Geography", "History", ...created]}
        value={value}
        onValueChange={setValue}
        onCreate={(topic) => {
          setCreated((previous) => [...previous, topic]);
          onCreate(topic);
        }}
        createLabel={(topic) => `Create topic “${topic}”`}
      />
    </form>
  );
}

describe("CreatableCombobox", () => {
  it("filters the options as you type and picks one", async () => {
    const { container } = render(<Topic />);
    await userEvent.type(screen.getByRole("combobox", { name: "Topic" }), "geo");
    expect(screen.queryByRole("option", { name: "History" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "Geography" }));
    expect(screen.getByRole("combobox", { name: "Topic" })).toHaveValue("Geography");
    expect(container.querySelector<HTMLInputElement>('input[name="topic"]')?.value).toBe("Geography");
  });

  it("offers to create a topic that doesn't exist, and keeps it for next time", async () => {
    const onCreate = vi.fn();
    render(<Topic onCreate={onCreate} />);
    const input = screen.getByRole("combobox", { name: "Topic" });
    await userEvent.type(input, "Kenyan Rugby");
    await userEvent.click(screen.getByRole("option", { name: "Create topic “Kenyan Rugby”" }));
    expect(onCreate).toHaveBeenCalledWith("Kenyan Rugby");
    expect(input).toHaveValue("Kenyan Rugby");

    await userEvent.clear(input);
    await userEvent.type(input, "rugby");
    expect(screen.getByRole("option", { name: "Kenyan Rugby" })).toBeInTheDocument();
  });

  it("doesn't offer to create a topic that already exists", async () => {
    render(<Topic />);
    await userEvent.type(screen.getByRole("combobox", { name: "Topic" }), "history");
    expect(screen.queryByRole("option", { name: /Create topic/ })).not.toBeInTheDocument();
  });
});
