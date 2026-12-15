import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowRight, ClipboardList, Clock3, FilePenLine, LogOut, RefreshCw, Save } from "lucide-react";
import { Link } from "wouter";
import { defaultSiteContent, type SiteContent } from "@shared/siteContentDefaults";

type Report = { id: number; name: string; phone: string; networkName: string; issue: string; status: "new" | "contacted" | "completed"; createdAt: string | Date };
type Tab = "reports" | "content";
const statusLabels: Record<Report["status"], string> = { new: "جديد", contacted: "تم التواصل", completed: "مكتمل" };

async function apiJson(url: string, init?: RequestInit) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...init });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "تعذر تنفيذ الطلب.");
  return data;
}

type TextFieldProps = { label: string; value: string; onChange: (value: string) => void; maxLength?: number; multiline?: boolean; hint?: string };
function TextField({ label, value, onChange, maxLength = 240, multiline = false, hint }: TextFieldProps) {
  return <label className="content-field"><span>{label}</span>{multiline ? <textarea value={value} maxLength={maxLength} rows={3} onChange={event => onChange(event.target.value)} /> : <input value={value} maxLength={maxLength} onChange={event => onChange(event.target.value)} />}{hint && <small>{hint}</small>}</label>;
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [tab, setTab] = useState<Tab>("reports");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingContent, setSavingContent] = useState(false);

  const loadReports = useCallback(async () => {
    const data = await apiJson("/api/admin/reports");
    setReports(data.reports);
  }, []);
  const loadContent = useCallback(async () => {
    const data = await apiJson("/api/admin/site-content");
    setContent(data.content);
  }, []);

  useEffect(() => {
    let active = true;
    apiJson("/api/admin/me").then(async data => {
      if (!active) return;
      if (!data.authenticated) { setAuthenticated(false); return; }
      await Promise.all([loadReports(), loadContent()]);
      if (active) setAuthenticated(true);
    }).catch(error => { if (active) { setMessage(error instanceof Error ? error.message : "تعذر الاتصال بالخادم."); setAuthenticated(false); } });
    return () => { active = false; };
  }, [loadReports, loadContent]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => { void loadReports().catch(error => setMessage(error instanceof Error ? error.message : "تعذر تحديث البلاغات.")); }, 5000);
    return () => window.clearInterval(timer);
  }, [authenticated, loadReports]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      await apiJson("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      setPassword(""); await Promise.all([loadReports(), loadContent()]); setAuthenticated(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تسجيل الدخول."); }
    finally { setBusy(false); }
  }
  async function refresh() {
    setBusy(true); setMessage("");
    try { await loadReports(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحميل البلاغات."); }
    finally { setBusy(false); }
  }
  async function changeStatus(id: number, status: Report["status"]) {
    setMessage("");
    try {
      await apiJson(`/api/admin/reports/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      setReports(rows => rows.map(report => report.id === id ? { ...report, status } : report));
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحديث الحالة."); }
  }
  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSavingContent(true); setMessage("");
    try {
      const data = await apiJson("/api/admin/site-content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) });
      setContent(data.content); setMessage("تم حفظ محتوى الموقع بنجاح.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حفظ المحتوى."); }
    finally { setSavingContent(false); }
  }
  function updateText<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
    setContent(current => ({ ...current, [key]: value }));
  }
  async function logout() {
    try { await apiJson("/api/admin/logout", { method: "POST" }); } finally { setAuthenticated(false); setReports([]); }
  }

  return <main className="admin-page" dir="rtl">
    <header className="admin-header"><Link href="/" className="admin-back"><ArrowRight size={18} aria-hidden="true" /> العودة للموقع</Link><span className="admin-brand">طوارئ الشبكات <span>لوحة الإدارة</span></span></header>
    {authenticated === null ? <p className="admin-loading" role="status">جارٍ التحقق من الجلسة…</p> : !authenticated ? <section className="admin-login" aria-labelledby="admin-login-title"><div className="admin-login-mark"><ClipboardList size={24} aria-hidden="true" /></div><p className="admin-eyebrow">إدارة الموقع والبلاغات</p><h1 id="admin-login-title">دخول الأدمن</h1><p className="admin-subtitle">هذه الصفحة مخصصة لحساب الإدارة المعتمد.</p><form onSubmit={login} className="admin-login-form"><label>البريد الإلكتروني<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label><label>كلمة المرور<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label><button className="admin-login-submit" disabled={busy}>{busy ? "جارٍ التحقق…" : "تسجيل الدخول"}</button>{message && <p className="admin-message" role="alert">{message}</p>}</form></section> : <section className="admin-content" aria-labelledby="admin-title">
      <div className="admin-title-row"><div><p className="admin-eyebrow">إدارة الموقع</p><h1 id="admin-title">لوحة التحكم</h1><p className="admin-subtitle">إدارة البلاغات وتحديث محتوى الصفحة العامة.</p></div><div className="admin-actions"><button type="button" className="admin-refresh" onClick={refresh} disabled={busy}><RefreshCw size={17} aria-hidden="true" /> تحديث</button><button type="button" className="admin-refresh" onClick={() => void logout()}><LogOut size={17} aria-hidden="true" /> خروج</button></div></div>
      <nav className="admin-tabs" aria-label="أقسام لوحة الإدارة"><button type="button" className={tab === "reports" ? "is-active" : ""} aria-current={tab === "reports" ? "page" : undefined} onClick={() => { setTab("reports"); setMessage(""); }}><ClipboardList size={18} aria-hidden="true" /> البلاغات <span>{reports.length}</span></button><button type="button" className={tab === "content" ? "is-active" : ""} aria-current={tab === "content" ? "page" : undefined} onClick={() => { setTab("content"); setMessage(""); }}><FilePenLine size={18} aria-hidden="true" /> محتوى الموقع</button></nav>
      {message && <p className={`admin-message${message.startsWith("تم حفظ") ? " admin-message--success" : ""}`} role={message.startsWith("تم حفظ") ? "status" : "alert"}>{message}</p>}
      {tab === "reports" ? <>
        <div className="admin-stats"><article><span>إجمالي البلاغات</span><strong>{reports.length}</strong></article><article><span>تحتاج متابعة</span><strong>{reports.filter(report => report.status === "new").length}</strong></article><article><span>آخر تحديث</span><strong><Clock3 size={16} aria-hidden="true" /> {reports.length ? new Date(reports[0].createdAt).toLocaleString("ar") : "—"}</strong></article></div>
        <section className="admin-table-card" aria-label="قائمة البلاغات"><div className="admin-table-scroll"><table><thead><tr><th>الاسم</th><th>اسم الشبكة</th><th>رقم التواصل</th><th>المشكلة</th><th>وقت الإرسال</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>{reports.map(report => <tr key={report.id}><td>{report.name}</td><td>{report.networkName}</td><td dir="auto">{report.phone}</td><td className="admin-issue">{report.issue}</td><td>{new Date(report.createdAt).toLocaleString("ar")}</td><td><span className={`report-badge report-badge--${report.status}`}>{statusLabels[report.status]}</span></td><td><select aria-label={`تغيير حالة البلاغ ${report.id}`} value={report.status} onChange={event => void changeStatus(report.id, event.target.value as Report["status"])}><option value="new">جديد</option><option value="contacted">تم التواصل</option><option value="completed">مكتمل</option></select><a className="admin-wa" href={`https://wa.me/${report.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">واتساب</a></td></tr>)}</tbody></table>{reports.length === 0 && <div className="admin-empty"><span><ClipboardList size={27} aria-hidden="true" /></span><strong>لا توجد بلاغات بعد</strong><p>ستظهر البلاغات هنا فور حفظها من نموذج الزائر.</p></div>}</div></section>
      </> : <form className="site-content-editor" onSubmit={saveContent}>
        <div className="content-editor-heading"><div><p className="admin-eyebrow">إعدادات الصفحة العامة</p><h2>تحرير محتوى الموقع</h2><p>تُحفظ التعديلات في قاعدة بيانات المشروع وتظهر للزوار بعد الحفظ.</p></div><button className="content-save" type="submit" disabled={savingContent}><Save size={18} aria-hidden="true" />{savingContent ? "جارٍ الحفظ…" : "حفظ التغييرات"}</button></div>
        <fieldset className="content-fieldset"><legend>الهوية والعنوان</legend><div className="content-field-grid"><TextField label="اسم الموقع" value={content.brandTitle} maxLength={80} onChange={value => updateText("brandTitle", value)} /><TextField label="وصف مختصر" value={content.brandSubtitle} maxLength={120} onChange={value => updateText("brandSubtitle", value)} /><TextField label="النص التعريفي الرئيسي" value={content.heroLead} maxLength={240} multiline onChange={value => updateText("heroLead", value)} /><TextField label="مسار الشعار" value={content.logoImage} maxLength={500} hint="مسار /manus-storage/ أو رابط HTTPS" onChange={value => updateText("logoImage", value)} /><TextField label="عنوان معرض الصور" value={content.galleryTitle} maxLength={100} onChange={value => updateText("galleryTitle", value)} /></div></fieldset>
        <fieldset className="content-fieldset"><legend>الصور التعريفية</legend><div className="content-field-grid"><TextField label="مسار صورة الفني" value={content.technicianImage} maxLength={500} hint="مسار /images/ أو /manus-storage/ أو رابط HTTPS." onChange={value => updateText("technicianImage", value)} /><TextField label="وصف صورة الفني" value={content.technicianAlt} maxLength={180} onChange={value => updateText("technicianAlt", value)} /><TextField label="مسار رسم الشبكة" value={content.diagramImage} maxLength={500} hint="مسار /images/ أو /manus-storage/ أو رابط HTTPS." onChange={value => updateText("diagramImage", value)} /><TextField label="وصف رسم الشبكة" value={content.diagramAlt} maxLength={180} onChange={value => updateText("diagramAlt", value)} /></div></fieldset>
        <fieldset className="content-fieldset"><legend>ألوان الهوية</legend><p className="admin-subtitle">غيّر الألوان واحفظ لتطبيقها على صفحة الزوار.</p><div className="content-field-grid">{([ ["themePrimary", "اللون الأساسي"], ["themeAccent", "لون التمييز"], ["themeBackground", "لون الخلفية"], ["themeText", "لون النص"], ] as const).map(([key, label]) => <label className="content-field content-color-field" key={key}><span>{label}</span><span className="content-color-control"><input type="color" aria-label={label} value={content[key]} onChange={event => updateText(key, event.target.value)} /><code>{content[key]}</code></span></label>)}</div></fieldset>
        <fieldset className="content-fieldset"><legend>نبذة الفريق</legend><div className="content-field-grid"><TextField label="عنوان النبذة" value={content.aboutTitle} maxLength={120} onChange={value => updateText("aboutTitle", value)} /><TextField label="مقدمة النبذة" value={content.aboutIntro} maxLength={240} onChange={value => updateText("aboutIntro", value)} />{content.aboutPoints.map((point, index) => <TextField key={index} label={`النقطة ${index + 1}`} value={point} maxLength={240} onChange={value => updateText("aboutPoints", content.aboutPoints.map((item, itemIndex) => itemIndex === index ? value : item))} />)}<TextField label="النص الختامي" value={content.aboutClosing} maxLength={300} multiline onChange={value => updateText("aboutClosing", value)} /></div></fieldset>
        <fieldset className="content-fieldset"><legend>الخدمات</legend><TextField label="عنوان قسم الخدمات" value={content.servicesTitle} maxLength={120} onChange={value => updateText("servicesTitle", value)} /><div className="content-service-grid">{content.services.map((service, index) => <section className="content-service" key={index} aria-label={`الخدمة ${index + 1}`}><h3>الخدمة {index + 1}</h3><TextField label="اسم الخدمة" value={service.title} maxLength={100} onChange={value => updateText("services", content.services.map((item, itemIndex) => itemIndex === index ? { ...item, title: value } : item))} /><TextField label="وصف الخدمة" value={service.description} maxLength={240} multiline onChange={value => updateText("services", content.services.map((item, itemIndex) => itemIndex === index ? { ...item, description: value } : item))} /></section>)}</div></fieldset>
        <fieldset className="content-fieldset"><legend>البلاغات والتواصل</legend><div className="content-field-grid"><TextField label="عبارة أعلى نموذج البلاغ" value={content.reportEyebrow} maxLength={100} onChange={value => updateText("reportEyebrow", value)} /><TextField label="عنوان نموذج البلاغ" value={content.reportTitle} maxLength={120} onChange={value => updateText("reportTitle", value)} /><TextField label="تعليمات النموذج" value={content.reportDescription} maxLength={240} multiline onChange={value => updateText("reportDescription", value)} /><TextField label="نص حقل الاسم" value={content.namePlaceholder} maxLength={100} onChange={value => updateText("namePlaceholder", value)} /><TextField label="نص حقل رقم التواصل" value={content.phonePlaceholder} maxLength={100} onChange={value => updateText("phonePlaceholder", value)} /><TextField label="نص حقل اسم الشبكة" value={content.networkPlaceholder} maxLength={100} onChange={value => updateText("networkPlaceholder", value)} /><TextField label="تعليمات وصف المشكلة" value={content.issuePlaceholder} maxLength={240} onChange={value => updateText("issuePlaceholder", value)} /><TextField label="عنوان قسم التواصل" value={content.contactTitle} maxLength={120} onChange={value => updateText("contactTitle", value)} /><TextField label="نص قسم التواصل" value={content.contactText} maxLength={240} multiline onChange={value => updateText("contactText", value)} /><TextField label="رقم واتساب الدولي" value={content.whatsappNumber} maxLength={15} hint="أرقام فقط مع مفتاح الدولة، مثل 967711068606" onChange={value => updateText("whatsappNumber", value)} /><TextField label="رقم واتساب المعروض" value={content.whatsappDisplayNumber} maxLength={30} onChange={value => updateText("whatsappDisplayNumber", value)} /><TextField label="وصف التذييل" value={content.footerSubtitle} maxLength={120} onChange={value => updateText("footerSubtitle", value)} /></div></fieldset>
        <div className="content-editor-footer"><span>المحتوى محفوظ على مستوى المشروع، وتغييره يؤثر على صفحة الزوار.</span><button className="content-save" type="submit" disabled={savingContent}><Save size={18} aria-hidden="true" />{savingContent ? "جارٍ الحفظ…" : "حفظ التغييرات"}</button></div>
      </form>}
    </section>}
  </main>;
}
