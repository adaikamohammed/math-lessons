-- =========================================================
-- المرحلة 0: إغلاق الكتابة العامة على بيانات المنصة
-- شغّله في: Supabase > SQL Editor > Run (مشروع hpgzmbibwewzebufczrr)
-- الموقع يقرأ ويكتب بمفتاح الخدمة (service_role) من الخادم فقط،
-- وهذا المفتاح يتجاوز RLS، فلن يتأثر عمل الموقع.
-- =========================================================

-- 1) جدول حالة المنصة: تفعيل RLS بلا أي سياسة = لا وصول للمفتاح العام (anon)
alter table public.math_platform_store enable row level security;
revoke all on public.math_platform_store from anon, authenticated;

-- 2) سلة التخزين math-assets: حذف أي سياسة كتابة/حذف مفتوحة على المفتاح العام
--    (القراءة تبقى عبر الروابط العامة للسلة لأن السلة عامة)
do $$
declare p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      and (coalesce(qual, '') || coalesce(with_check, '')) like '%math-assets%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

-- 3) تحقق: يجب ألا تظهر أي سياسة كتابة لـ anon/public على storage.objects
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects';
