import { describe, expect, it } from "vitest";
import { defaultSiteContent, siteContentSchema } from "../shared/siteContent";
import { withLatestSiteContentAdditions } from "../shared/siteContentDefaults";

describe("site content image sources", () => {
  it("accepts the default content and valid HTTPS image URLs", () => {
    expect(siteContentSchema.safeParse(defaultSiteContent).success).toBe(true);
    expect(siteContentSchema.shape.logoImage.safeParse("https://images.example/logo.webp").success).toBe(true);
  });

  it("accepts safe local image assets and rejects unsafe local paths", () => {
    expect(siteContentSchema.shape.logoImage.safeParse("/images/network-technician.webp").success).toBe(true);
    for (const value of ["/images/../secret.webp", "/images/nested/file.webp", "/images/"]) {
      expect(siteContentSchema.shape.logoImage.safeParse(value).success).toBe(false);
    }
  });

  it.each(["https://", "https://[", "https://bad host/logo.png", "https://user:secret@images.example/logo.png"])(
    "rejects malformed or credential-bearing image URL %s",
    value => expect(siteContentSchema.shape.logoImage.safeParse(value).success).toBe(false),
  );
});

describe("site content upgrades", () => {
  it("accepts both previously saved four-item content and the new six-item defaults", () => {
    const previousContent = {
      ...defaultSiteContent,
      aboutPoints: defaultSiteContent.aboutPoints.slice(0, 4),
      services: defaultSiteContent.services.slice(0, 4),
    };

    expect(siteContentSchema.safeParse(previousContent).success).toBe(true);
    expect(siteContentSchema.safeParse(defaultSiteContent).success).toBe(true);
  });

  it("fills the new palette defaults when parsing older saved content and rejects malformed colors", () => {
    const { themePrimary: _primary, themeAccent: _accent, themeBackground: _background, themeText: _text, ...legacyContent } = defaultSiteContent;
    const parsed = siteContentSchema.safeParse(legacyContent);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.themePrimary).toBe(defaultSiteContent.themePrimary);
    expect(siteContentSchema.safeParse({ ...defaultSiteContent, themePrimary: "url(javascript:alert(1))" }).success).toBe(false);
  });

  it("adds new default services to old saved content while preserving user edits", () => {
    const previousContent = {
      ...defaultSiteContent,
      aboutPoints: defaultSiteContent.aboutPoints.slice(0, 4),
      services: defaultSiteContent.services.slice(0, 4),
    };
    previousContent.aboutPoints[1] = "حل جميع قفلات اللوب (Loop) بجميع أنواعها.";
    previousContent.services[0] = { ...previousContent.services[0], title: "خدمة مخصصة" };

    const upgraded = withLatestSiteContentAdditions(previousContent);

    expect(upgraded.aboutPoints).toHaveLength(6);
    expect(upgraded.aboutPoints[1]).toBe("حل قفلات اللوب (Loop) الميدانيه والصيانه.");
    expect(upgraded.services).toHaveLength(6);
    expect(upgraded.services[0].title).toBe("خدمة مخصصة");
    expect(upgraded.services[4].title).toBe("تركيبات مودمات");
    expect(upgraded.services[5].title).toBe("حل مشاكل الشبكات");
  });
});
