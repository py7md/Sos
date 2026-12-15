export interface WhatsAppReportDetails {
  name: string;
  phone: string;
  networkName: string;
  issue: string;
}

export function buildWhatsAppReportUrl(
  whatsappNumber: string,
  brandTitle: string,
  report: WhatsAppReportDetails,
): string {
  const recipient = whatsappNumber.replace(/\D/g, "");
  const message = [
    `بلاغ صيانة - ${brandTitle.trim()}`,
    "",
    `الاسم: ${report.name.trim()}`,
    `رقم التواصل: ${report.phone.trim()}`,
    `اسم الشبكة: ${report.networkName.trim()}`,
    "",
    "تفاصيل المشكلة:",
    report.issue.trim(),
  ].join("\n");

  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}
