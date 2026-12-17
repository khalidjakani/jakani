-- =====================================================================
-- نظام إدارة المحل — المخطّط الكامل (PostgreSQL / Supabase)
-- =====================================================================
-- الفكرة: كل ما يحتاجه محلّ في حيّ شعبي، بلا تعقيد:
--   منتجات + مخزون · بيع سريع · ديون الزبناء (الكريدي) · مصاريف · تقارير
--
-- الأمان: كل صف يحمل user_id، وسياسة RLS تمنع أي مستخدم من رؤية صفوف غيره.
-- كل الجداول والوظائف تحت المخطّط public.
--
-- التشغيل: Supabase → SQL Editor → الصق الملف كاملًا → Run.
-- أو عبر السجلّ: supabase migration new hanout && ...
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- ١. المنتجات والمخزون
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid(),
  name        text not null,
  category    text not null default 'عام',
  cost        numeric(10,2) not null default 0 check (cost  >= 0),
  price       numeric(10,2) not null default 0 check (price >= 0),
  stock       numeric(10,2) not null default 0,
  low_stock   numeric(10,2) not null default 3,
  unit        text not null default 'وحدة',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ٢. الزبناء (للكريدي)
-- ---------------------------------------------------------------------
create table if not exists public.customers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  name       text not null,
  phone      text,
  note       text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ٣. المبيعات
-- ---------------------------------------------------------------------
create table if not exists public.sales (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid(),
  customer_id uuid references public.customers(id) on delete set null,
  total       numeric(10,2) not null default 0,
  paid        numeric(10,2) not null default 0,
  method      text not null default 'cash',   -- cash | credit | transfer
  note        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.sale_items (
  id         uuid primary key default gen_random_uuid(),
  sale_id    uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  qty        numeric(10,2) not null check (qty > 0),
  unit_price numeric(10,2) not null default 0,
  unit_cost  numeric(10,2) not null default 0     -- يُحفظ وقت البيع (تاريخ التكلفة)
);

-- ---------------------------------------------------------------------
-- ٤. تسديدات الكريدي والمصاريف
-- ---------------------------------------------------------------------
create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  amount      numeric(10,2) not null check (amount > 0),
  note        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.expenses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  category   text not null default 'عام',      -- كراء | كهرباء | نقل | بضاعة ...
  amount     numeric(10,2) not null check (amount > 0),
  note       text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ٥. الوظيفة الأساسية: بيع ذرّي (ينشئ الفاتورة + ينقص المخزون)
-- ---------------------------------------------------------------------
-- الاستعمال من التطبيق:
--   rpc('create_sale', { p_items: [{"product_id":"...","qty":2,"price":8}],
--                        p_customer: null, p_paid: 16, p_method: 'cash' })
create or replace function public.create_sale(
  p_items     jsonb,
  p_customer  uuid    default null,
  p_paid      numeric default null,
  p_method    text    default 'cash',
  p_note      text    default null
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_sale  uuid;
  v_total numeric := 0;
  it      jsonb;
  v_pid   uuid;
  v_qty   numeric;
  v_price numeric;
begin
  insert into public.sales (user_id, customer_id, method, note)
  values (auth.uid(), p_customer, p_method, p_note)
  returning id into v_sale;

  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_pid   := (it->>'product_id')::uuid;
    v_qty   := (it->>'qty')::numeric;
    if v_qty is null or v_qty <= 0 then
      raise exception 'كمية غير صالحة: %', it;
    end if;

    insert into public.sale_items (sale_id, product_id, qty, unit_price, unit_cost)
    select v_sale, p.id, v_qty,
           coalesce((it->>'price')::numeric, p.price),
           p.cost
      from public.products p
     where p.id = v_pid and p.user_id = auth.uid();

    update public.products
       set stock = stock - v_qty
     where id = v_pid and user_id = auth.uid();
  end loop;

  select coalesce(sum(qty * unit_price), 0) into v_total
    from public.sale_items where sale_id = v_sale;

  update public.sales
     set total = v_total,
         paid  = coalesce(p_paid, v_total)
   where id = v_sale;

  return v_sale;
end $$;

-- ---------------------------------------------------------------------
-- ٦. العروض (Views) — security_invoker حتى تبقى RLS فعّالة
-- ---------------------------------------------------------------------
create or replace view public.v_customer_balance
with (security_invoker = true) as
select c.id,
       c.name,
       c.phone,
       coalesce((select sum(s.total - s.paid) from public.sales s where s.customer_id = c.id), 0)
       - coalesce((select sum(p.amount)        from public.payments p where p.customer_id = c.id), 0)
         as balance
  from public.customers c;

create or replace view public.v_today
with (security_invoker = true) as
select user_id,
       count(*)                      as sales_count,
       coalesce(sum(total), 0)       as revenue,
       coalesce(sum(paid), 0)        as cash_in,
       coalesce(sum(total - paid), 0) as credit_given
  from public.sales
 where created_at >= date_trunc('day', now())
 group by user_id;

create or replace view public.v_low_stock
with (security_invoker = true) as
select id, user_id, name, stock, low_stock, unit
  from public.products
 where active and stock <= low_stock;

create or replace view public.v_month_profit
with (security_invoker = true) as
with rev as (
  select s.user_id,
         coalesce(sum(i.qty * i.unit_price), 0) as revenue,
         coalesce(sum(i.qty * i.unit_cost), 0)  as cogs
    from public.sales s
    join public.sale_items i on i.sale_id = s.id
   where s.created_at >= date_trunc('month', now())
   group by s.user_id
), exp as (
  select user_id, coalesce(sum(amount), 0) as expenses
    from public.expenses
   where created_at >= date_trunc('month', now())
   group by user_id
)
select coalesce(r.user_id, e.user_id) as user_id,
       coalesce(r.revenue, 0)         as revenue,
       coalesce(r.revenue, 0) - coalesce(r.cogs, 0) - coalesce(e.expenses, 0) as profit
  from rev r
  full join exp e on e.user_id = r.user_id;

-- ---------------------------------------------------------------------
-- ٧. الأمان: RLS + صلاحيات
-- ---------------------------------------------------------------------
alter table public.products   enable row level security;
alter table public.customers  enable row level security;
alter table public.sales      enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments   enable row level security;
alter table public.expenses   enable row level security;

drop policy if exists p_products_own   on public.products;
drop policy if exists p_customers_own  on public.customers;
drop policy if exists p_sales_own      on public.sales;
drop policy if exists p_payments_own   on public.payments;
drop policy if exists p_expenses_own   on public.expenses;
drop policy if exists p_sale_items_own on public.sale_items;

create policy p_products_own on public.products
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy p_customers_own on public.customers
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy p_sales_own on public.sales
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy p_payments_own on public.payments
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy p_expenses_own on public.expenses
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- بنود الفاتورة: مرتبطة بفاتورة يملكها المستخدم
create policy p_sale_items_own on public.sale_items
  for all to authenticated
  using (exists (select 1 from public.sales s where s.id = sale_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sales s where s.id = sale_id and s.user_id = auth.uid()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.products, public.customers,
      public.sales, public.sale_items, public.payments, public.expenses to authenticated;
grant select on public.v_customer_balance, public.v_today, public.v_low_stock,
      public.v_month_profit to authenticated;
grant execute on function public.create_sale(jsonb, uuid, numeric, text, text) to authenticated;

-- لا وصول للزوّار المجهولين (anon) في هذا النظام
revoke all on public.products, public.customers, public.sales, public.sale_items,
       public.payments, public.expenses from anon;
revoke all on public.v_customer_balance, public.v_today, public.v_low_stock,
       public.v_month_profit from anon;
