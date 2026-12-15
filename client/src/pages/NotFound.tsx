import { Button } from "@/components/ui/button";
import { AlertCircle, Home } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Redirect unknown client-side routes to the canonical 404 URL.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  return (
    <main dir="rtl" className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg sm:p-10" aria-labelledby="not-found-title">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-sky-50 text-sky-800" aria-hidden="true">
          <AlertCircle className="h-9 w-9" />
        </div>
        <p className="mb-2 text-sm font-semibold text-sky-800">طوارئ الشبكات</p>
        <h1 id="not-found-title" className="mb-2 text-4xl font-bold text-slate-900">404</h1>
        <h2 className="mb-4 text-xl font-semibold text-slate-700">لم نعثر على هذه الصفحة</h2>
        <p className="mb-8 leading-relaxed text-slate-600">قد يكون الرابط غير صحيح أو أن الصفحة لم تعد متاحة. يمكنك العودة إلى الصفحة الرئيسية لمراجعة خدمات الشبكات والصيانة.</p>
        <Button onClick={() => setLocation("/")} className="min-h-11 gap-2 bg-[#0c426b] px-6 text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#0a3556] active:translate-y-0">
          <Home className="h-4 w-4" aria-hidden="true" />
          العودة إلى الصفحة الرئيسية
        </Button>
      </section>
    </main>
  );
}
