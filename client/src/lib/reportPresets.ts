export interface ReportIssuePreset {
  id: string;
  title: string;
  summary: string;
  text: string;
}

export const reportIssuePresets: ReportIssuePreset[] = [
  {
    id: "network-electricity",
    title: "شبكتي فيها مشاكل بالكهربا",
    summary: "فحص كهرباء الشبكة وارتفاع الفاتورة.",
    text: "معي شرت بالشبكة، الفاتورة بتطلع دبل ومعي مشاكل بالشبكة. اشتي تفحصوا لي الكهربا حق الشبكة.",
  },
  {
    id: "network-loop",
    title: "شبكتي ملوبه كل يوم",
    summary: "اللوب يرجع بعد إعادة تشغيل الشبكة.",
    text: "في لوب بالشبكة، مادري فين، ولما أطفي الشبكة وأولعها تشتغل طبيعي. اشتي حل نهائي.",
  },
  {
    id: "modem-installation",
    title: "تركبو لي مودمات",
    summary: "تركيب مودمات وتمديد الشبكة.",
    text: "اشتي تركبوا لي مودمات وتمدّوا لي الشبكة.",
  },
];
