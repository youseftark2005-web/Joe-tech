-- JOE Tech: قاعدة البيانات كاملة (متشغّلة بالفعل على مشروع Joe tech)
-- لو عملت مشروع Supabase جديد، شغّل الملف ده مرة واحدة من SQL Editor
-- وبعد ما صاحب التطبيق يعمل حسابه على الموقع، خليه المالك بالسطر ده:
--   insert into public.specialists select id from auth.users where email = 'الإيميل';

-- ---------- صاحب التطبيق ----------
create table if not exists public.specialists (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.specialists enable row level security;
revoke all on public.specialists from anon, authenticated;

create or replace function public.is_specialist() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.specialists where user_id = (select auth.uid()));
$$;
revoke all on function public.is_specialist() from public, anon;
grant execute on function public.is_specialist() to authenticated;

-- ---------- الأجهزة ----------
create table if not exists public.repairs (
  id              bigint generated always as identity primary key,
  created_at      timestamptz default now(),
  user_id         uuid default auth.uid() references auth.users (id) on delete cascade,
  family          text,
  model           text,
  tech_name       text,
  customer_name   text,
  customer_phone  text,
  imei            text,
  passcode        text,
  device_details  text,
  diagnosis       text,
  repair_types    text[],
  priority        text default 'عادي',
  notes           text,
  repair_at       timestamptz,
  part_type       text,
  part_cost       numeric default 0,
  price           numeric default 0,
  profit          numeric generated always as (price - part_cost) stored,
  status          text default 'جديد',
  inspection      jsonb default '{}',
  intake_photos   text[] not null default '{}',
  delivery_photos text[] not null default '{}'
);
alter table public.repairs enable row level security;
drop policy if exists "own repairs" on public.repairs;
create policy "own repairs" on public.repairs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.repairs from anon, authenticated;
grant select, insert, update, delete on public.repairs to authenticated;

-- ---------- بيانات المحل ----------
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  shop_name text, logo_url text, facebook_url text, tiktok_url text, whatsapp_url text,
  instagram_url text, youtube_url text, snapchat_url text, twitter_url text, linkedin_url text
);
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

-- ---------- كشف الجهاز ----------
-- كل فني بيشوف ويعدّل كشوفاته هو بس
create table if not exists public.device_checks (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  shop_name      text,
  tech_name      text,
  model          text not null,
  serial         text,
  battery_health integer check (battery_health between 1 and 100),
  parts          jsonb not null default '{}',
  condition      text,
  notes          text
);
alter table public.device_checks add column if not exists battery_cycles integer check (battery_cycles between 0 and 9999);
create index if not exists checks_user_date on public.device_checks (user_id, created_at desc);

alter table public.device_checks enable row level security;
drop policy if exists "checks are private" on public.device_checks;
create policy "checks are private" on public.device_checks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.device_checks from anon, authenticated;
grant select, insert, update, delete on public.device_checks to authenticated;

-- ---------- مساعد الـ Panic ----------
-- حد يومي لمساعد الـ Panic، علشان محدش يصرف رصيد الـ AI بتاعك
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default current_date,
  calls   int  not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security; -- من غير سياسات: محدش يقرا أو يعدّل مباشرة
revoke all on public.ai_usage from anon, authenticated;

-- بترجع true لو لسه فيه رصيد النهارده. غيّر رقم 40 لو عايز
create or replace function public.use_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare used int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage as u (user_id, day, calls) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set calls = u.calls + 1
  returning u.calls into used;
  return used <= 40;
end $$;
revoke all on function public.use_ai() from public, anon;
grant execute on function public.use_ai() to authenticated;

-- ---------- المتجر والطلبات ----------
-- كل الفنيين بيشوفوا الأسعار، وصاحب التطبيق بس اللي يعدّلها
create table if not exists public.store_prices (
  model    text not null,
  part     text not null,
  price    numeric check (price >= 0),
  delivery text,
  primary key (model, part)
);
create table if not exists public.store_settings (
  id       int primary key default 1 check (id = 1),
  delivery text,
  whatsapp text
);
alter table public.store_settings add column if not exists whatsapp text;
alter table public.store_settings add column if not exists facebook text check (facebook ~ '^https://([a-z]+\.)?(facebook\.com|fb\.com|m\.me)/');

alter table public.store_prices enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "read prices" on public.store_prices;
create policy "read prices" on public.store_prices for select to authenticated using (true);
drop policy if exists "owner edits prices" on public.store_prices;
create policy "owner edits prices" on public.store_prices for all to authenticated
  using ((select public.is_specialist())) with check ((select public.is_specialist()));

drop policy if exists "read store" on public.store_settings;
create policy "read store" on public.store_settings for select to authenticated using (true);
drop policy if exists "owner edits store" on public.store_settings;
create policy "owner edits store" on public.store_settings for all to authenticated
  using ((select public.is_specialist())) with check ((select public.is_specialist()));

revoke all on public.store_prices, public.store_settings from anon;
grant select, insert, update, delete on public.store_prices, public.store_settings to authenticated;

-- الطلبات: الفني بيشوف طلباته بس، وصاحب التطبيق بيشوف كله ويرد
create table if not exists public.store_orders (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  tech_name      text not null check (length(tech_name) between 1 and 80),
  shop_name      text not null check (length(shop_name) between 1 and 80),
  phone          text not null check (length(phone) between 8 and 20),
  model          text not null check (length(model) <= 60),
  part           text not null check (length(part) <= 80),
  qty            int  not null default 1 check (qty between 1 and 999),
  urgent         boolean not null default false,
  reply_price    numeric check (reply_price >= 0),
  reply_delivery text,
  reply_note     text,
  replied_at     timestamptz,
  shipped_at     timestamptz,
  delivered_at   timestamptz
);
alter table public.store_orders add column if not exists shipped_at timestamptz;
alter table public.store_orders add column if not exists delivered_at timestamptz;
alter table public.store_orders enable row level security;

drop policy if exists "see orders" on public.store_orders;
create policy "see orders" on public.store_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_specialist()));
drop policy if exists "make orders" on public.store_orders;
create policy "make orders" on public.store_orders for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "owner replies" on public.store_orders;
create policy "owner replies" on public.store_orders for update to authenticated
  using ((select public.is_specialist())) with check ((select public.is_specialist()));

-- الفني مايقدرش يكتب في خانات الرد
revoke all on public.store_orders from anon, authenticated;
grant select on public.store_orders to authenticated;
grant insert (user_id, tech_name, shop_name, phone, model, part, qty, urgent) on public.store_orders to authenticated;
grant update (reply_price, reply_delivery, reply_note, replied_at, shipped_at, delivered_at) on public.store_orders to authenticated;

-- ---------- الحساب هو اللي بيحدد الفني ----------
-- الاسم والمحل والتليفون بيتكتبوا مرة واحدة مع الحساب، والطلبات بتاخدهم منه في السيرفر
alter table public.profiles add column if not exists tech_name text;
alter table public.profiles add column if not exists phone text;

create or replace function public.new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, tech_name, shop_name, phone) values (
    new.id,
    nullif(left(trim(new.raw_user_meta_data ->> 'tech_name'), 80), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'shop_name'), 80), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'phone'), 20), ''))
  on conflict (user_id) do nothing;
  return new;
end $$;
revoke all on function public.new_account() from public, anon, authenticated;
drop trigger if exists new_account on auth.users;
create trigger new_account after insert on auth.users for each row execute function public.new_account();

-- حساب واحد لكل رقم تليفون (01… و+201… نفس الرقم)، والفني مايقدرش يغيّر رقمه
create unique index if not exists one_account_per_phone on public.profiles (right(regexp_replace(phone, '\D', '', 'g'), 10));
create or replace function public.keep_phone() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and old.phone is not null and new.phone is distinct from old.phone then
    raise exception 'رقم التليفون ثابت مع الحساب';
  end if;
  return new;
end $$;
drop trigger if exists keep_phone on public.profiles;
create trigger keep_phone before update on public.profiles for each row execute function public.keep_phone();

create or replace function public.order_from_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  new.user_id := auth.uid();
  select * into p from public.profiles where user_id = new.user_id;
  if coalesce(trim(p.tech_name), '') = '' or coalesce(trim(p.shop_name), '') = '' or length(coalesce(p.phone, '')) < 8 then
    raise exception 'كمّل اسمك واسم المحل ورقمك في «حسابي» الأول';
  end if;
  new.tech_name := left(p.tech_name, 80);
  new.shop_name := left(p.shop_name, 80);
  new.phone := left(p.phone, 20);
  return new;
end $$;
revoke all on function public.order_from_account() from public, anon, authenticated;
drop trigger if exists order_from_account on public.store_orders;
create trigger order_from_account before insert on public.store_orders for each row execute function public.order_from_account();
revoke insert on public.store_orders from authenticated;
revoke insert (user_id, tech_name, shop_name, phone, model, part, qty, urgent) on public.store_orders from authenticated;
grant insert (model, part, qty, urgent) on public.store_orders to authenticated;

-- ---------- الصور: باكيت خاص، كل واحد في فولدر باسم حسابه ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "own photos read" on storage.objects;
create policy "own photos read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own photos add" on storage.objects;
create policy "own photos add" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own photos delete" on storage.objects;
create policy "own photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- ---------- الاشتراك: أسبوع تجربة، وبعده صاحب التطبيق بيجدّد ----------
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ends_at timestamptz not null default now() + interval '7 days',
  trial   boolean not null default true
);
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant update (ends_at, trial) on public.subscriptions to authenticated;
drop policy if exists "see subscription" on public.subscriptions;
create policy "see subscription" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_specialist()));
drop policy if exists "owner renews" on public.subscriptions;
create policy "owner renews" on public.subscriptions for update to authenticated
  using ((select public.is_specialist())) with check ((select public.is_specialist()));

alter table public.store_settings add column if not exists sub_price numeric check (sub_price >= 0);
drop policy if exists "owner sees accounts" on public.profiles;
create policy "owner sees accounts" on public.profiles for select to authenticated using ((select public.is_specialist()));

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  -- اللي بعت «حوّلت» بيستنى موافقة صاحب التطبيق، حتى لو باقيله أيام
  select public.is_specialist() or exists (select 1 from public.subscriptions
    where user_id = (select auth.uid()) and ends_at > now() and asked_at is null);
$$;
revoke all on function public.is_active() from public, anon;
grant execute on function public.is_active() to authenticated;

-- اللي اشتراكه خلص مايقدرش يضيف أو يعدّل. بياناته القديمة بتفضل محفوظة
drop policy if exists "active adds repairs" on public.repairs;
create policy "active adds repairs" on public.repairs as restrictive for insert to authenticated with check ((select public.is_active()));
drop policy if exists "active edits repairs" on public.repairs;
create policy "active edits repairs" on public.repairs as restrictive for update to authenticated using ((select public.is_active()));
drop policy if exists "active adds checks" on public.device_checks;
create policy "active adds checks" on public.device_checks as restrictive for insert to authenticated with check ((select public.is_active()));
drop policy if exists "active edits checks" on public.device_checks;
create policy "active edits checks" on public.device_checks as restrictive for update to authenticated using ((select public.is_active()));
drop policy if exists "active orders" on public.store_orders;
create policy "active orders" on public.store_orders as restrictive for insert to authenticated with check ((select public.is_active()));
drop policy if exists "active adds photos" on storage.objects;
create policy "active adds photos" on storage.objects as restrictive for insert to authenticated with check (bucket_id <> 'photos' or (select public.is_active()));

create or replace function public.new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, tech_name, shop_name, phone) values (
    new.id,
    nullif(left(trim(new.raw_user_meta_data ->> 'tech_name'), 80), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'shop_name'), 80), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'phone'), 20), ''))
  on conflict (user_id) do nothing;
  insert into public.subscriptions (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;


-- طلب التجديد: الفني بيختار الباقة ويحوّل إنستا باي ويبعت، وصاحب التطبيق بيأكد
alter table public.store_settings add column if not exists instapay text;
alter table public.store_settings add column if not exists instapay_link text check (instapay_link like 'https://ipn.eg/%');
alter table public.store_settings add column if not exists sub_plans jsonb;
alter table public.subscriptions add column if not exists asked_at timestamptz;
alter table public.subscriptions add column if not exists asked_note text check (length(asked_note) <= 100);
alter table public.subscriptions add column if not exists asked_months int check (asked_months in (1, 3, 9, 12));
alter table public.subscriptions add column if not exists refused boolean not null default false;
grant update (asked_at, asked_note, asked_months, refused) on public.subscriptions to authenticated;

create or replace function public.ask_renewal_plan(note text, months int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(trim(note), '') = '' then raise exception 'اكتب الاسم أو الرقم اللي حوّلت منه'; end if;
  if months is null or months not in (1, 3, 9, 12) then raise exception 'اختار مدة الاشتراك'; end if;
  update public.subscriptions set asked_at = now(), asked_note = left(trim(note), 100), asked_months = months, refused = false where user_id = auth.uid();
  if not found then raise exception 'الحساب مالوش اشتراك، كلّم صاحب التطبيق'; end if;
end $$;
revoke all on function public.ask_renewal_plan(text, int) from public, anon;
grant execute on function public.ask_renewal_plan(text, int) to authenticated;


-- ---------- الحماية ----------
alter table public.repairs alter column user_id set not null;
create index if not exists repairs_user_date on public.repairs (user_id, created_at desc);
create index if not exists store_orders_user_date on public.store_orders (user_id, created_at desc);

-- رقم موبايل مصري بس، وبشكل واحد
create or replace function public.clean_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select '0' || substring(regexp_replace(translate(p, '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g') from '^(?:0020|20|0)?(1[0125]\d{8})$');
$$;
revoke all on function public.clean_phone(text) from public, anon, authenticated;

create or replace function public.keep_phone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if length(trim(coalesce(new.tech_name, ''))) < 2 or length(trim(coalesce(new.shop_name, ''))) < 2 then
    raise exception 'اكتب اسم الفني واسم المحل';
  end if;
  if tg_op = 'UPDATE' then
    if new.phone is not distinct from old.phone then return new; end if;
    if old.phone is not null then
      if public.clean_phone(new.phone) is not distinct from public.clean_phone(old.phone) then new.phone := old.phone; return new; end if;
      raise exception 'رقم التليفون ثابت مع الحساب';
    end if;
  end if;
  new.phone := public.clean_phone(new.phone);
  if new.phone is null then raise exception 'اكتب رقم موبايل مصري صح، 11 رقم وبيبدأ بـ 01'; end if;
  return new;
end $$;
revoke all on function public.keep_phone() from public, anon, authenticated;
drop trigger if exists keep_phone_new on public.profiles;
create trigger keep_phone_new before insert on public.profiles for each row execute function public.keep_phone();

-- أسبوع التجربة مرة واحدة لكل رقم صحيح، حتى لو الحساب اتمسح واتعمل تاني
create table if not exists public.trial_phones (phone_hash text primary key);
alter table public.trial_phones enable row level security;
revoke all on public.trial_phones from anon, authenticated;
create or replace function public.new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tel text := public.clean_phone(new.raw_user_meta_data ->> 'phone'); fresh int := 0;
  person text := left(trim(coalesce(new.raw_user_meta_data ->> 'tech_name', '')), 80);
  shop text := left(trim(coalesce(new.raw_user_meta_data ->> 'shop_name', '')), 80);
begin
  -- شرط الحساب: اسم الفني، واسم المحل، ورقم موبايل صح
  if length(person) < 2 or length(shop) < 2 or tel is null then raise exception 'account_details_required'; end if;
  insert into public.profiles (user_id, tech_name, shop_name, phone) values (new.id, person, shop, tel) on conflict (user_id) do nothing;
  insert into public.trial_phones values (encode(sha256(convert_to(tel, 'UTF8')), 'hex')) on conflict do nothing;
  get diagnostics fresh = row_count;
  insert into public.subscriptions (user_id, ends_at) values (new.id, case when fresh = 1 then now() + interval '7 days' else now() end)
  on conflict (user_id) do nothing;
  return new;
end $$;
revoke all on function public.new_account() from public, anon, authenticated;

-- الفني يمسح حسابه وكل بياناته بنفسه. الصور بتتمسح من التطبيق قبلها
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'سجّل دخولك الأول'; end if;
  if public.is_specialist() then raise exception 'حساب صاحب التطبيق مابيتمسحش من هنا'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- حدود للأحجام، علشان محدش يملا قاعدة البيانات
alter table public.profiles drop constraint if exists profiles_sizes;
alter table public.profiles add constraint profiles_sizes check (length(tech_name) <= 80 and length(shop_name) <= 80 and length(phone) <= 20
  and length(logo_url) <= 500000 and (logo_url = '' or logo_url ~* '^(https://|data:image/(png|jpeg|webp);base64,)'));
alter table public.repairs drop constraint if exists repairs_sizes;
alter table public.repairs add constraint repairs_sizes check (length(family) <= 60 and length(model) <= 80 and length(tech_name) <= 80 and length(customer_name) <= 120
  and length(customer_phone) <= 30 and length(imei) <= 40 and length(passcode) <= 100 and length(device_details) <= 2000 and length(diagnosis) <= 4000 and length(notes) <= 4000
  and length(priority) <= 30 and length(status) <= 30 and length(part_type) <= 600 and cardinality(repair_types) <= 60 and length(array_to_string(repair_types, ',')) <= 3000
  and length(inspection::text) <= 5000 and part_cost between 0 and 10000000 and price between 0 and 10000000
  and cardinality(intake_photos) <= 8 and cardinality(delivery_photos) <= 8 and length(array_to_string(intake_photos || delivery_photos, ',')) <= 2500);
alter table public.device_checks drop constraint if exists checks_sizes;
alter table public.device_checks add constraint checks_sizes check (length(shop_name) <= 80 and length(tech_name) <= 80 and length(model) <= 80 and length(serial) <= 40
  and length(condition) <= 40 and length(notes) <= 4000 and length(parts::text) <= 5000);

-- صورة السيريال ووقت التسليم
alter table public.repairs add column if not exists serial_photo text, add column if not exists delivered_at timestamptz;
alter table public.device_checks add column if not exists serial_photo text, add column if not exists delivered_at timestamptz;
alter table public.repairs drop constraint if exists repairs_serial_photo;
alter table public.repairs add constraint repairs_serial_photo check (length(serial_photo) <= 200);
alter table public.device_checks drop constraint if exists checks_serial_photo;
alter table public.device_checks add constraint checks_serial_photo check (length(serial_photo) <= 200);

-- اسم العميل ورقمه في كشف الجهاز
alter table public.device_checks add column if not exists customer_name text, add column if not exists customer_phone text;
alter table public.device_checks drop constraint if exists checks_customer;
alter table public.device_checks add constraint checks_customer check (length(customer_name) <= 120 and length(customer_phone) <= 30);

-- حد يومي لكل حساب
create or replace function public.daily_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then return new; end if;
  execute format('select count(*) from public.%I where user_id = $1 and created_at > now() - interval ''1 day''', tg_table_name) into n using auth.uid();
  if n >= tg_argv[0]::int then raise exception 'وصلت للحد اليومي، جرّب بكرة'; end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function public.daily_limit() from public, anon, authenticated;
drop trigger if exists daily_limit on public.repairs;
create trigger daily_limit before insert on public.repairs for each row execute function public.daily_limit('300');
drop trigger if exists daily_limit on public.device_checks;
create trigger daily_limit before insert on public.device_checks for each row execute function public.daily_limit('300');
drop trigger if exists daily_limit on public.store_orders;
create trigger daily_limit before insert on public.store_orders for each row execute function public.daily_limit('50');

create or replace function public.can_add_photo() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and (select count(*) from storage.objects where bucket_id = 'photos'
    and name like (select auth.uid())::text || '/%' and created_at > now() - interval '1 day') < 400;
$$;
revoke all on function public.can_add_photo() from public, anon;
grant execute on function public.can_add_photo() to authenticated;
drop policy if exists "active adds photos" on storage.objects;
create policy "active adds photos" on storage.objects as restrictive for insert to authenticated with check (bucket_id <> 'photos' or (select public.can_add_photo()));

-- مساعد الـ Panic للمشتركين بس
create or replace function public.use_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare used int;
begin
  if auth.uid() is null or not public.is_active() then return false; end if;
  insert into public.ai_usage as u (user_id, day, calls) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set calls = u.calls + 1
  returning u.calls into used;
  return used <= 40;
end $$;

-- إشعار لصاحب التطبيق لما فني جديد يعمل حساب (functions/new-tech)
create extension if not exists pg_net;

create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  hook_secret text not null default (gen_random_uuid()::text || gen_random_uuid()::text),
  public_key text,
  private_key text
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
grant select, update on public.push_config to service_role;
insert into public.push_config (id) values (1) on conflict do nothing;

create table if not exists public.push_devices (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_devices_user on public.push_devices (user_id);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;
grant select, insert, update, delete on public.push_devices to authenticated;
grant select, delete on public.push_devices to service_role;
grant select on public.profiles to service_role;
drop policy if exists "owner devices" on public.push_devices;
create policy "owner devices" on public.push_devices for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_specialist()))
  with check (user_id = (select auth.uid()) and (select public.is_specialist()));

-- لو الإشعار فشل لأي سبب، حساب الفني بيتعمل عادي
create or replace function public.send_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://wdtrmganassusghrafyw.supabase.co/functions/v1/new-tech',
    body := case when tg_table_name = 'push_devices' then jsonb_build_object('endpoint', to_jsonb(new) ->> 'endpoint')
      else jsonb_build_object('user_id', new.user_id) end,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select hook_secret from public.push_config where id = 1)),
    timeout_milliseconds := 10000);
  return null;
exception when others then
  raise warning 'send_push: %', sqlerrm;
  return null;
end $$;
revoke all on function public.send_push() from public, anon, authenticated;
drop trigger if exists new_tech_push on public.subscriptions;
create trigger new_tech_push after insert on public.subscriptions for each row execute function public.send_push();
drop trigger if exists push_test on public.push_devices;
create trigger push_test after insert on public.push_devices for each row execute function public.send_push();

-- ---------- ورقة العميل: الضمان وصفحة المتابعة (t.html) ----------
alter table public.repairs add column if not exists track_code text not null default replace(gen_random_uuid()::text, '-', ''),
  add column if not exists warranty jsonb not null default '{}', add column if not exists show_price boolean not null default false,
  add column if not exists received_at timestamptz;
alter table public.repairs drop constraint if exists repairs_receipt;
alter table public.repairs add constraint repairs_receipt check (track_code ~ '^[0-9a-f]{32}$' and jsonb_typeof(warranty) = 'object' and length(warranty::text) <= 3000);
-- سعر كل قطعة للعميل: {"شاشة": 3000}
alter table public.repairs add column if not exists part_prices jsonb not null default '{}';
-- work_price مابقاش مستخدم. سايبينه علشان النسخ القديمة المفتوحة ماتقفش
alter table public.repairs add column if not exists work_price numeric not null default 0;
alter table public.repairs drop constraint if exists repairs_work_price;
alter table public.repairs add constraint repairs_work_price check (work_price >= 0 and work_price < 100000000);
alter table public.repairs drop constraint if exists repairs_part_prices;
alter table public.repairs add constraint repairs_part_prices check (jsonb_typeof(part_prices) = 'object' and length(part_prices::text) <= 3000);
create unique index if not exists repairs_track_code on public.repairs (track_code);
alter table public.profiles add column if not exists address text, add column if not exists terms text;
alter table public.profiles drop constraint if exists profiles_receipt;
alter table public.profiles add constraint profiles_receipt check (length(address) <= 200 and length(terms) <= 1500);

-- لون الجهاز في الكشف، علشان صورته
alter table public.device_checks add column if not exists color text;
alter table public.device_checks drop constraint if exists checks_color;
alter table public.device_checks add constraint checks_color check (length(color) <= 40);

-- جهاز رجع بمشكلة تانية: إيصال جديد مربوط بالقديم
alter table public.repairs add column if not exists return_of bigint references public.repairs (id) on delete set null;
create index if not exists repairs_return_of on public.repairs (return_of) where return_of is not null;

-- العميل بيشوف جهازه بالكود السري بس. من غير اسمه ورقمه والباسورد والتكلفة والملاحظات، والسعر لو الورقة مطبوعة بيه
create or replace function public.track_repair(code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', r.id, 'family', r.family, 'model', r.model, 'color', substring(r.device_details from '^اللون: ([^،]+)'),
    'issue', regexp_replace(r.device_details, '^اللون: [^،]+(، ?)?', ''), 'imei', r.imei, 'tech', r.tech_name,
    'work', r.repair_types, 'parts', r.part_type, 'warranty', r.warranty,
    'price', case when r.show_price then r.price end, 'prices', case when r.show_price then r.part_prices end,
    'step', case when r.delivered_at is not null then 'done' when r.status = 'جاهز للاستلام' then 'ready' when r.status = 'قيد الإصلاح' then 'fix'
      when coalesce(btrim(r.diagnosis), '') <> '' then 'diag' else 'wait' end,
    'received_at', coalesce(r.received_at, r.created_at), 'repair_at', r.repair_at, 'delivered_at', r.delivered_at,
    'shop', p.shop_name, 'phone', p.phone, 'address', p.address,
    'logo', case when p.logo_url like 'data:image/%' then p.logo_url end)
  from public.repairs r left join public.profiles p on p.user_id = r.user_id
  where r.track_code = code and code ~ '^[0-9a-f]{32}$'
$$;
revoke all on function public.track_repair(text) from public, anon, authenticated;
grant execute on function public.track_repair(text) to anon, authenticated;

-- ---------- رسالة واتساب للعميل لما جهازه يبقى جاهز (functions/customer-ready) ----------
alter table public.repairs add column if not exists ready_sent_at timestamptz, add column if not exists ready_error text;
alter table public.repairs drop constraint if exists repairs_ready_error;
alter table public.repairs add constraint repairs_ready_error check (length(ready_error) <= 300);
grant select on public.repairs to service_role;
grant update (ready_sent_at, ready_error) on public.repairs to service_role;
create or replace function public.tell_customer_ready() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://wdtrmganassusghrafyw.supabase.co/functions/v1/customer-ready',
    body := jsonb_build_object('id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select hook_secret from public.push_config where id = 1)),
    timeout_milliseconds := 10000);
  return null;
exception when others then
  raise warning 'tell_customer_ready: %', sqlerrm;
  return null;
end $$;
revoke all on function public.tell_customer_ready() from public, anon, authenticated;
drop trigger if exists customer_ready on public.repairs;
create trigger customer_ready after update of status on public.repairs for each row
  when (new.status = 'جاهز للاستلام' and old.status is distinct from new.status and new.delivered_at is null and new.ready_sent_at is null and coalesce(new.customer_phone, '') <> '')
  execute function public.tell_customer_ready();

notify pgrst, 'reload schema';
