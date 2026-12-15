import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Activity, Cable, CheckCircle2, ChevronLeft, CircuitBoard, Gauge, MessageCircle, Router, Wifi } from "lucide-react";
import { defaultSiteContent, type SiteContent } from "@shared/siteContentDefaults";
import { buildWhatsAppReportUrl } from "@/lib/whatsappReport";
import { reportIssuePresets } from "@/lib/reportPresets";

const serviceIcons = [Cable, CircuitBoard, Gauge, Activity, Router, Wifi];

export default function Home() {
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [reportStatus, setReportStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issue, setIssue] = useState("");
  const [isIssueFocused, setIsIssueFocused] = useState(false);
  const submittingRef = useRef(false);
  const issueFieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/site-content", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("تعذر تحميل إعدادات الصفحة.");
        return response.json();
      })
      .then(data => { if (active && data.content) setContent(data.content as SiteContent); })
      .catch(() => { /* Keep the built-in copy available if the content service is temporarily unavailable. */ });
    return () => { active = false; };
  }, []);

  async function handleReportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setReportStatus("جارٍ تجهيز رسالة البلاغ وفتح واتساب…");
    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      networkName: String(formData.get("networkName") ?? "").trim(),
      issue: String(formData.get("issue") ?? "").trim(),
    };
    const whatsappReportUrl = buildWhatsAppReportUrl(content.whatsappNumber, content.brandTitle, payload);
    const saveRequest = fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).then(async response => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر حفظ نسخة من البلاغ في لوحة الإدارة.");
    });

    let whatsappWindow: Window | null = null;
    try {
      whatsappWindow = window.open(whatsappReportUrl, "_blank");
    } catch {
      // If the browser blocks a new tab, continue in the current tab below.
    }
    if (whatsappWindow) {
      whatsappWindow.opener = null;
      setReportStatus("تم فتح واتساب برسالة جاهزة. راجع التفاصيل ثم اضغط إرسال داخل التطبيق.");
    } else {
      window.location.assign(whatsappReportUrl);
    }

    try {
      await saveRequest;
    } catch {
      setReportStatus("فتحنا واتساب برسالتك، لكن تعذّر حفظ نسخة من البلاغ في لوحة الإدارة.");
    } finally {
      if (whatsappWindow) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  }

  const whatsappUrl = `https://wa.me/${content.whatsappNumber}`;
  const technicianSrcSet = content.technicianImage === "/images/network-technician-480.webp"
    ? "/images/network-technician-480.webp 480w, /images/network-technician-768.webp 768w"
    : undefined;
  const diagramSrcSet = content.diagramImage === "/images/network-diagram-480.webp"
    ? "/images/network-diagram-480.webp 480w, /images/network-diagram-768.webp 768w"
    : undefined;
  function selectIssuePreset(text: string) {
    setIssue(text);
    setIsIssueFocused(true);
    requestAnimationFrame(() => {
      const field = issueFieldRef.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
  }

  return (
    <div className="site-stage" dir="rtl">
      <div className="mobile-site" style={{ "--site-primary": content.themePrimary, "--site-accent": content.themeAccent, "--site-background": content.themeBackground, "--site-text": content.themeText } as CSSProperties}>
        <a className="skip-link" href="#main-content">تخطَّ إلى المحتوى</a>
        <header className="site-header">
          <a className="brand" href="#top" aria-label={`${content.brandTitle}، الصفحة الرئيسية`}>
            <img className="brand__logo" src={content.logoImage} alt={`شعار ${content.brandTitle}`} width="60" height="66" fetchPriority="high" />
            <span className="brand__text"><strong>{content.brandTitle}</strong><span>{content.brandSubtitle}</span></span>
          </a>
          <nav className="site-nav" aria-label="التنقل الرئيسي">
            <a href="#services">الخدمات</a>
            <a href="#report">إرسال بلاغ</a>
          </nav>
          <a className="header-contact" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="تواصل معنا عبر واتساب"><MessageCircle size={19} aria-hidden="true" /><span>تواصل</span></a>
        </header>
        <main id="main-content">
          <section className="hero" id="top" aria-labelledby="hero-title">
            <div className="hero__copy">
              <p className="hero__eyebrow"><span className="hero__signal" aria-hidden="true" /><span>صيانة ميدانية للشبكات والكهرباء</span></p>
              <h1 id="hero-title">{content.brandTitle}</h1><p className="hero__lead">{content.heroLead}</p>
              <a className="button button--whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={20} aria-hidden="true" /><span>تواصل معنا عبر واتساب</span><ChevronLeft size={18} aria-hidden="true" /></a>
              <a className="phone-link" href={whatsappUrl} target="_blank" rel="noreferrer" dir="ltr">{content.whatsappDisplayNumber}</a>
            </div>
          </section>
          <section className="gallery-section" aria-labelledby="gallery-title">
            <div className="section-heading section-heading--compact"><h2 id="gallery-title">{content.galleryTitle}</h2></div>
            <div className="photo-gallery">
              <figure className="photo-frame photo-frame--technician"><img src={content.technicianImage} srcSet={technicianSrcSet} sizes="(max-width: 520px) 46vw, 212px" alt={content.technicianAlt} loading="lazy" width="480" height="289" /></figure>
              <figure className="photo-frame photo-frame--diagram"><img src={content.diagramImage} srcSet={diagramSrcSet} sizes="(max-width: 520px) 46vw, 212px" alt={content.diagramAlt} loading="lazy" width="480" height="397" /></figure>
            </div>
          </section>
          <section className="about-section" aria-labelledby="about-title">
            <div className="section-heading"><h2 id="about-title">{content.aboutTitle}</h2></div>
            <p className="about-intro">{content.aboutIntro}</p>
            <ul className="about-list">{content.aboutPoints.map((point, index) => <li key={index}><CheckCircle2 aria-hidden="true" /><span>{point}</span></li>)}</ul>
            <p className="about-close">{content.aboutClosing}</p>
          </section>
          <section className="services-section" id="services" aria-labelledby="services-title">
            <div className="section-heading"><h2 id="services-title">{content.servicesTitle}</h2></div>
            <div className="service-list">{content.services.map(({ title, description }, index) => { const Icon = serviceIcons[index] ?? Activity; return <article className="service-item" key={index}><span className="service-item__icon"><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span><div className="service-item__copy"><h3>{title}</h3><p>{description}</p></div><ChevronLeft className="service-item__chevron" size={18} aria-hidden="true" /></article>; })}</div>
          </section>
          <section className="report-section" id="report" aria-labelledby="report-title">
            <div className="section-heading"><span className="report-eyebrow">{content.reportEyebrow}</span><h2 id="report-title">{content.reportTitle}</h2><p>{content.reportDescription}</p></div>
            <form className="report-form" onSubmit={handleReportSubmit}>
              <label className="report-field"><span>الاسم</span><input name="name" autoComplete="name" required maxLength={100} placeholder={content.namePlaceholder} /></label>
              <label className="report-field"><span>رقم التواصل</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" required minLength={6} maxLength={30} pattern="[+0-9 ().-]+" placeholder={content.phonePlaceholder} dir="auto" /></label>
              <label className="report-field"><span>اسم الشبكة</span><input name="networkName" required minLength={2} maxLength={120} placeholder={content.networkPlaceholder} /></label>
              {!issue.trim() && !isIssueFocused && <div className="report-presets" role="group" aria-labelledby="report-presets-title">
                <div className="report-presets__heading"><strong id="report-presets-title">مشاكل شائعة</strong><span>اختر وصفًا جاهزًا أو اكتب مشكلتك بنفسك.</span></div>
                <div className="report-presets__list">{reportIssuePresets.map((preset, index) => <button className="report-preset" type="button" key={preset.id} onClick={() => selectIssuePreset(preset.text)} aria-label={`استخدم وصف البلاغ: ${preset.title}`}>
                  <span className="report-preset__number" aria-hidden="true">0{index + 1}</span>
                  <span className="report-preset__copy"><strong>{preset.title}</strong><small>{preset.summary}</small></span>
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>)}</div>
              </div>}
              <label className="report-field"><span>وصف المشكلة</span><textarea ref={issueFieldRef} name="issue" value={issue} onChange={event => setIssue(event.currentTarget.value)} onFocus={() => setIsIssueFocused(true)} onBlur={() => setIsIssueFocused(false)} required minLength={8} maxLength={2000} rows={5} placeholder={content.issuePlaceholder} /></label>
              <p className="report-form__hint">سيُفتح واتساب برسالة جاهزة بتفاصيلك؛ راجعها ثم اضغط «إرسال» داخل واتساب.</p>
              <button className="button report-submit" type="submit" disabled={isSubmitting}><MessageCircle size={18} aria-hidden="true" /><span>{isSubmitting ? "جارٍ فتح واتساب…" : "إرسال البلاغ إلى واتساب"}</span></button>
              <p className={`report-status${isSubmitting ? " report-status--pending" : reportStatus.startsWith("تم فتح واتساب") ? " report-status--success" : ""}`} role="status" aria-live="polite">{reportStatus}</p>
            </form>
          </section>
          <section className="contact-section" id="contact" aria-labelledby="contact-title"><div className="contact-icon"><MessageCircle size={25} aria-hidden="true" /></div><h2 id="contact-title">{content.contactTitle}</h2><p>{content.contactText}</p>
            <a className="button button--whatsapp button--full" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={20} aria-hidden="true" /><span>ابدأ محادثة واتساب</span><ChevronLeft size={18} aria-hidden="true" /></a>
            <a className="contact-number" href={whatsappUrl} target="_blank" rel="noreferrer" dir="ltr">{content.whatsappDisplayNumber}</a>
          </section>
        </main>
        <footer className="site-footer"><a className="footer-brand" href="#top"><img src={content.logoImage} alt="" width="35" height="39" loading="lazy" /><span>{content.brandTitle}</span></a><p>{content.footerSubtitle}</p><span className="footer-rule" /><small>© {new Date().getFullYear()} {content.brandTitle}</small></footer>
      </div>
    </div>
  );
}
