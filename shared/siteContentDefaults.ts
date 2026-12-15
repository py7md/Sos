export type SiteContent = {
  themePrimary: string;
  themeAccent: string;
  themeBackground: string;
  themeText: string;
  brandTitle: string;
  brandSubtitle: string;
  logoImage: string;
  heroLead: string;
  galleryTitle: string;
  technicianImage: string;
  technicianAlt: string;
  diagramImage: string;
  diagramAlt: string;
  aboutTitle: string;
  aboutIntro: string;
  aboutPoints: string[];
  aboutClosing: string;
  servicesTitle: string;
  services: { title: string; description: string }[];
  reportEyebrow: string;
  reportTitle: string;
  reportDescription: string;
  namePlaceholder: string;
  phonePlaceholder: string;
  networkPlaceholder: string;
  issuePlaceholder: string;
  contactTitle: string;
  contactText: string;
  whatsappNumber: string;
  whatsappDisplayNumber: string;
  footerSubtitle: string;
};

const legacyLoopPoint = "حل جميع قفلات اللوب (Loop) بجميع أنواعها.";
const revisedLoopPoint = "حل قفلات اللوب (Loop) الميدانيه والصيانه.";

export const defaultSiteContent: SiteContent = {
  themePrimary: "#10354a",
  themeAccent: "#d79a39",
  themeBackground: "#f4f7f4",
  themeText: "#183b3d",
  brandTitle: "طوارئ الشبكات",
  brandSubtitle: "صيانة الشبكات والكهرباء",
  logoImage: "/images/tawarinet-logo-240.webp",
  heroLead: "نركّب ونمدّد الشبكات ونهيّئ المودمات، ونعالج قفلات اللوب ومشكلات الكهرباء والفولتية والانقطاع المتكرر. خبرة 8 سنوات وتواصل مباشر عبر واتساب.",
  galleryTitle: "تجهيزات الشبكات",
  technicianImage: "/images/network-technician-480.webp",
  technicianAlt: "فني يعمل على تجهيزات شبكة واتصالات",
  diagramImage: "/images/network-diagram-480.webp",
  diagramAlt: "رسم يوضح اتصال أجهزة ومكونات الشبكة",
  aboutTitle: "فريق صيانة بخبرة 8 سنوات",
  aboutIntro: "نحن فريق صيانة بخبرة 8 سنوات بالمجال:",
  aboutPoints: [
    "تركيب وتمديد وتوسعة الشبكات بسرعة واحترافية.",
    revisedLoopPoint,
    "حل مشاكل الشبكات بالكهرباء وفحص الفاقد ونقص الفولتية.",
    "حل مشاكل المناطق التي تظل تفصل باستمرار.",
    "تركيبات مودمات الشبكات وتهيئتها.",
    "حل مشاكل الشبكات وأعطال الاتصال والتغطية.",
  ],
  aboutClosing: "بكادر احترافي ومميز.. ما في شيء بالشبكات والكهرباء يصعب علينا أو يأخذ وقت.",
  servicesTitle: "صيانة الشبكات والكهرباء",
  services: [
    { title: "تركيب وتمديد الشبكات", description: "تركيب الشبكات وتمديدها وتوسعتها بما يناسب احتياج الموقع." },
    { title: "حل قفلات اللوب", description: "فحص ميداني لقفلات اللوب وأعمال الصيانة لمعالجة السبب." },
    { title: "فحص الكهرباء والفولتية", description: "فحص الفاقد ونقص الفولتية المرتبط بمشكلات الشبكة." },
    { title: "معالجة الفصل المستمر", description: "متابعة المناطق التي تتكرر فيها انقطاعات الشبكة." },
    { title: "تركيبات مودمات", description: "تركيب وتهيئة مودمات الشبكة وتمديدها بما يناسب تغطية الموقع." },
    { title: "حل مشاكل الشبكات", description: "فحص أعطال الاتصال وضعف التغطية والانقطاعات وإيجاد حل مناسب." },
  ],
  reportEyebrow: "نحن جاهزون للمساعدة",
  reportTitle: "إرسال بلاغ صيانة",
  reportDescription: "اختر وصفًا جاهزًا للمشكلة أو اكتب تفاصيلها، ثم راجع رسالة واتساب قبل إرسالها.",
  namePlaceholder: "اكتب اسمك",
  phonePlaceholder: "اكتب رقم التواصل",
  networkPlaceholder: "اكتب اسم الشبكة",
  issuePlaceholder: "اختر مشكلة جاهزة أو اشرح المشكلة ومتى بدأت...",
  contactTitle: "تحتاج فحصًا للشبكة؟",
  contactText: "راسل فريق طوارئ الشبكات على واتساب واذكر المشكلة ورقم التواصل.",
  whatsappNumber: "967711068606",
  whatsappDisplayNumber: "711068606",
  footerSubtitle: "صيانة الشبكات والكهرباء",
};

export const DEFAULT_SITE_CONTENT = defaultSiteContent;

export function withLatestSiteContentAdditions(content: SiteContent): SiteContent {
  const aboutPoints = content.aboutPoints.map(point => point === legacyLoopPoint ? revisedLoopPoint : point);
  return {
    ...content,
    aboutPoints: [...aboutPoints, ...defaultSiteContent.aboutPoints.slice(aboutPoints.length)],
    services: [...content.services, ...defaultSiteContent.services.slice(content.services.length)],
  };
}
