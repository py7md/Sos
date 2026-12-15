import { describe, expect, it } from "vitest";
import { reportIssuePresets } from "../client/src/lib/reportPresets";

describe("report issue presets", () => {
  it("provides the three requested one-tap issue drafts", () => {
    expect(reportIssuePresets.map(preset => preset.title)).toEqual([
      "شبكتي فيها مشاكل بالكهربا",
      "شبكتي ملوبه كل يوم",
      "تركبو لي مودمات",
    ]);
    expect(reportIssuePresets[0].text).toContain("الفاتورة بتطلع دبل");
    expect(reportIssuePresets[0].text).toContain("تفحصوا لي الكهربا حق الشبكة");
    expect(reportIssuePresets[1].text).toContain("في لوب بالشبكة");
    expect(reportIssuePresets[1].text).toContain("اشتي حل نهائي");
    expect(reportIssuePresets[2].text).toContain("تركبوا لي مودمات");
    expect(reportIssuePresets[2].text).toContain("تمدّوا لي الشبكة");
  });
});
