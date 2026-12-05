/** رابط يُنزَّل مباشرة على الهاتف: Supabase يعيد Content-Disposition: attachment عند وجود ?download= */
export function directDownloadUrl(url: string, name?: string): string {
  if (!/\/storage\/v1\/object\/public\//.test(url)) return url; // ملف محلي: خاصية download كافية
  const base = url.split("#")[0].replace(/([?&])download=[^&]*&?/, "$1").replace(/[?&]$/, "");
  const fileName = (name || "document.pdf").replace(/[\/:*?"<>|]+/g, "-");
  const withExt = /\.pdf$/i.test(fileName) ? fileName : `${fileName}.pdf`;
  return `${base}${base.includes("?") ? "&" : "?"}download=${encodeURIComponent(withExt)}`;
}
