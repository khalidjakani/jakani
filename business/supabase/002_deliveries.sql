-- =====================================================================
-- 002 — جدول التوصيلات
-- =====================================================================
-- الفلسفة: التوصيل ليس «طلبًا» فقط، بل **بيع + لوجستيك**.
-- لذلك كل توصيل ينشئ فاتورة عبر create_sale() تلقائيًا:
--   • المخزون ينقص لحظة الطلب (لا تبيع ما لم تعد تملكه)
--   • الكريدي أو النقد يُسجّل في نفس اللحظة
--   • ثم تُتابَع حالة الطلب: pending → on_route → delivered
-- =====================================================================

create table if not exists public.deliveries (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid(),
  sale_id       uuid references public.sales(id) on delete set null,
  customer_id   uuid references public.customers(id) on delete set null,
  contact_name  text,
  phone         text,
  address       text,
  area          text,                                  -- الحي / الزنقة
  amount        numeric(10,2) not null default 0,
  paid          numeric(10,2) not null default 0,
  status        text not null default 'pending'
                 check (status in ('pending','on_route','delivered','cancelled')),
  scheduled_at  timestamptz not null default now(),     -- الوقت المطلوب
  delivered_at  timestamptz,
  note          text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_deliveries_open
  on public.deliveries (user_id, status, scheduled_at);

-- ---------------------------------------------------------------------
-- إنشاء توصيل (مع الفاتورة والمخزون) في عملية واحدة
-- ---------------------------------------------------------------------
create or replace function public.create_delivery(
  p_items     jsonb,
  p_contact   text       default null,
  p_phone     text       default null,
  p_address   text       default null,
  p_area      text       default null,
  p_customer  uuid       default null,
  p_paid      numeric    default null,
  p_scheduled timestamptz default null,
  p_note      text       default null
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_sale  uuid;
  v_del   uuid;
  v_total numeric := 0;
  v_paid  numeric;
  v_meth  text;
begin
  v_paid := coalesce(p_paid, -1);
  -- إن لم يُدفع شيء صراحةً، فالطلب كريدي حتى يُسدّد
  v_meth := case when v_paid < 0 then 'credit' else 'cash' end;

  v_sale := public.create_sale(
    p_items,
    p_customer,
    case when v_paid < 0 then 0 else v_paid end,
    v_meth,
    coalesce(p_note, 'توصيل')
  );

  select coalesce(sum(qty * unit_price), 0) into v_total
    from public.sale_items where sale_id = v_sale;

  insert into public.deliveries (
    user_id, sale_id, customer_id, contact_name, phone, address, area,
    amount, paid, scheduled_at, note
  ) values (
    auth.uid(), v_sale, p_customer, p_contact, p_phone, p_address, p_area,
    v_total, greatest(v_paid, 0), coalesce(p_scheduled, now()), p_note
  ) returning id into v_del;

  return v_del;
end $$;

-- ---------------------------------------------------------------------
-- تغيير الحالة (وتسجيل وقت التسليم)
-- ---------------------------------------------------------------------
create or replace function public.set_delivery_status(p_id uuid, p_status text)
returns void
language plpgsql
security invoker
as $$
begin
  if p_status not in ('pending','on_route','delivered','cancelled') then
    raise exception 'حالة غير معروفة: %', p_status;
  end if;

  update public.deliveries
     set status = p_status,
         delivered_at = case when p_status = 'delivered' then now() else delivered_at end
   where id = p_id and user_id = auth.uid();
end $$;

-- تسديد توصيل كان كريديًا (يسجّل دفعة ويحدّث الفاتورة)
create or replace function public.pay_delivery(p_id uuid, p_amount numeric default null)
returns void
language plpgsql
security invoker
as $$
declare
  d       public.deliveries;
  v_amt   numeric;
  v_total numeric;
begin
  select * into d from public.deliveries where id = p_id and user_id = auth.uid();
  if not found then raise exception 'توصيل غير موجود'; end if;

  v_amt := coalesce(p_amount, d.amount - d.paid);
  if v_amt <= 0 then return; end if;

  if d.customer_id is not null then
    insert into public.payments (user_id, customer_id, amount, note)
    values (auth.uid(), d.customer_id, v_amt, 'تسديد توصيل');
  end if;

  update public.deliveries
     set paid = least(paid + v_amt, amount)
   where id = p_id;

  if d.sale_id is not null then
    select total into v_total from public.sales where id = d.sale_id;
    update public.sales
       set paid = least(paid + v_amt, v_total)
     where id = d.sale_id;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- العروض
-- ---------------------------------------------------------------------
create or replace view public.v_deliveries_open
with (security_invoker = true) as
select id, user_id, sale_id, customer_id, contact_name, phone, address, area,
       amount, paid, status, scheduled_at, note, created_at,
       (scheduled_at < now() - interval '30 minutes') as is_late,
       round(extract(epoch from (now() - scheduled_at)) / 60)::int as late_minutes
  from public.deliveries
 where status in ('pending', 'on_route')
 order by scheduled_at;

create or replace view public.v_deliveries_today
with (security_invoker = true) as
select user_id,
       count(*)                                                          as total,
       count(*) filter (where status = 'pending')                        as pending,
       count(*) filter (where status = 'on_route')                       as on_route,
       count(*) filter (where status = 'delivered')                      as delivered,
       count(*) filter (where status = 'cancelled')                      as cancelled,
       coalesce(sum(amount), 0)                                          as amount_total,
       coalesce(sum(amount - paid), 0)                                   as unpaid_total
  from public.deliveries
 where created_at >= date_trunc('day', now())
 group by user_id;

-- ---------------------------------------------------------------------
-- الأمان
-- ---------------------------------------------------------------------
alter table public.deliveries enable row level security;

drop policy if exists p_deliveries_own on public.deliveries;
create policy p_deliveries_own on public.deliveries
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.deliveries to authenticated;
grant select on public.v_deliveries_open, public.v_deliveries_today to authenticated;
grant execute on function public.create_delivery(jsonb, text, text, text, text, uuid, numeric, timestamptz, text) to authenticated;
grant execute on function public.set_delivery_status(uuid, text) to authenticated;
grant execute on function public.pay_delivery(uuid, numeric) to authenticated;

revoke all on public.deliveries from anon;
revoke all on public.v_deliveries_open, public.v_deliveries_today from anon;
revoke truncate, references, trigger on public.deliveries from authenticated, anon;
