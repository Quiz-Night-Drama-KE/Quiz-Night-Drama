import { describe, expect, it } from "vitest";
import { isOffensiveTeamName } from "./teamNameFilter";

describe("isOffensiveTeamName", () => {
  it.each(["Fuck Yeah", "SHIT happens", "sh1t", "b!tch".replace("!", "i"), "f u c k", "f.u.c.k", "Matako Squad", "kumanina", "Team Msenge", "Wa-Malaya", "Kuma", "mavi", "Shenzi Type", "Fala", "$hit", "@ss", "Pr0f4nity fuck"])("blocks %s", (name) => {
    expect(isOffensiveTeamName(name)).toBe(true);
  });

  it.each(["Scunthorpe United", "Assembly Line", "Cockatoos", "Dickens Club", "Mavis", "Falafel Kings", "Kumasi Kings", "Titans", "Brainiacs", "Quiz Khalifa", "Team 5", "Café Déjà vu", "Malayalam"])("allows %s", (name) => {
    expect(isOffensiveTeamName(name)).toBe(false);
  });
});
