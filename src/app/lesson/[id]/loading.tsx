export default function LessonLoading() {
  return (
    <div className="pb-12 pt-3 space-y-4" aria-busy="true" aria-label="جارٍ تحميل الدرس">
      <div className="bg-white rounded-3xl border border-slate-100 p-4 space-y-3 animate-pulse">
        <div className="h-4 w-1/3 rounded-full bg-slate-200" />
        <div className="h-6 w-4/5 rounded-full bg-slate-200" />
        <div className="h-3 w-1/2 rounded-full bg-slate-100" />
      </div>
      <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden animate-pulse">
        <div className="h-9 bg-slate-100" />
        <div className="h-[420px] bg-slate-200/70" />
      </div>
    </div>
  );
}
