import { describe, expect, it } from "vitest";
import { buildWhatsAppReportUrl } from "../client/src/lib/whatsappReport";

describe("buildWhatsAppReportUrl", () => {
  it("includes every report field in an Arabic WhatsApp draft", () => {
    const url = new URL(buildWhatsAppReportUrl("+967 711 068 606", "طوارئ الشبكات", {
      name: "أحمد علي",
      phone: "+967 700 123 456",
      networkName: "شبكة الحي",
      issue: "الإنترنت ينقطع كل مساء",
    }));

    expect(url.origin + url.pathname).toBe("https://wa.me/967711068606");
    expect(url.searchParams.get("text")).toBe([
      "بلاغ صيانة - طوارئ الشبكات",
      "",
      "الاسم: أحمد علي",
      "رقم التواصل: +967 700 123 456",
      "اسم الشبكة: شبكة الحي",
      "",
      "تفاصيل المشكلة:",
      "الإنترنت ينقطع كل مساء",
    ].join("\n"));
  });

  it("encodes punctuation and multi-line problem descriptions without losing them", () => {
    const url = new URL(buildWhatsAppReportUrl("967711068606", "طوارئ الشبكات", {
      name: "سارة & محمد",
      phone: "711000111",
      networkName: "Network #2",
      issue: "انقطاع متكرر\nبدأ اليوم صباحًا",
    }));

    const message = url.searchParams.get("text") ?? "";
    expect(message).toContain("سارة & محمد");
    expect(message).toContain("Network #2");
    expect(message).toContain("انقطاع متكرر\nبدأ اليوم صباحًا");
  });
});
