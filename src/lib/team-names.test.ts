import { describe, expect, it } from "vitest";

import { faTeamName } from "@/lib/team-names";

describe("faTeamName", () => {
  it("keeps a Persian name from the backend as it came", () => {
    expect(faTeamName("خیبر خرم‌آباد")).toBe("خیبر خرم‌آباد");
    expect(faTeamName("پرسپولیس")).toBe("پرسپولیس");
  });

  it("translates an English club, ignoring case, accents and club suffixes", () => {
    expect(faTeamName("Blackburn")).toBe("بلکبرن");
    expect(faTeamName("Wrexham")).toBe("رکسام");
    expect(faTeamName("Borussia Mönchengladbach")).toBe("مونشن‌گلادباخ");
    expect(faTeamName("1. FC Köln")).toBe("کلن");
    expect(faTeamName("Sepahan FC")).toBe("سپاهان");
    expect(faTeamName("AS Roma")).toBe("رم");
  });

  it("keeps English only when there is no Persian name", () => {
    expect(faTeamName("Some New Club")).toBe("Some New Club");
  });
});
