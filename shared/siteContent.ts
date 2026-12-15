import { z } from "zod";
import { defaultSiteContent } from "./siteContentDefaults";

export { defaultSiteContent };

const textField = (max: number) => z.string().trim().min(1).max(max);
const colorField = z.string().regex(/^#[0-9a-fA-F]{6}$/, "أدخل لون HEX بصيغة #RRGGBB.");
const imageSource = z.string().trim().min(1).max(500).refine(
  value => {
    if (value.startsWith("/manus-storage/")) return true;
    if (/^\/images\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(value)) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
    } catch {
      return false;
    }
  },
  "أدخل مسار تخزين المشروع أو رابط HTTPS صالحًا.",
);

export const siteContentSchema = z.object({
  themePrimary: colorField.default(defaultSiteContent.themePrimary),
  themeAccent: colorField.default(defaultSiteContent.themeAccent),
  themeBackground: colorField.default(defaultSiteContent.themeBackground),
  themeText: colorField.default(defaultSiteContent.themeText),
  brandTitle: textField(80),
  brandSubtitle: textField(120),
  logoImage: imageSource,
  heroLead: textField(240),
  galleryTitle: textField(100),
  technicianImage: imageSource,
  technicianAlt: textField(180),
  diagramImage: imageSource,
  diagramAlt: textField(180),
  aboutTitle: textField(120),
  aboutIntro: textField(240),
  aboutPoints: z.array(textField(240)).min(4).max(6),
  aboutClosing: textField(300),
  servicesTitle: textField(120),
  services: z.array(z.object({ title: textField(100), description: textField(240) })).min(4).max(6),
  reportEyebrow: textField(100),
  reportTitle: textField(120),
  reportDescription: textField(240),
  namePlaceholder: textField(100),
  phonePlaceholder: textField(100),
  networkPlaceholder: textField(100),
  issuePlaceholder: textField(240),
  contactTitle: textField(120),
  contactText: textField(240),
  whatsappNumber: z.string().trim().regex(/^\d{8,15}$/, "أدخل الرقم الدولي أرقامًا فقط، مثل 967711068606."),
  whatsappDisplayNumber: z.string().trim().min(6).max(30).regex(/^[+\d\s().-]+$/),
  footerSubtitle: textField(120),
});

export type SiteContent = z.infer<typeof siteContentSchema>;
export const DEFAULT_SITE_CONTENT = defaultSiteContent;
