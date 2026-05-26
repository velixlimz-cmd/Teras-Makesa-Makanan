-- ============================================================
-- FIX: "Database error creating new user"
-- Jalankan SEMUA script ini di Supabase → SQL Editor → Run
-- ============================================================

-- 1. Perbaiki fungsi trigger (lebih aman, tidak error saat cast role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role_val public.user_role;
begin
  -- Role default kasir; hanya admin/kasir yang valid
  user_role_val := 'kasir';
  if new.raw_user_meta_data->>'role' in ('admin', 'kasir') then
    user_role_val := (new.raw_user_meta_data->>'role')::public.user_role;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    user_role_val
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name;

  return new;
end;
$$;

-- 2. Pastikan trigger terpasang di auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Izin untuk role internal Supabase Auth (PENTING)
grant usage on schema public to supabase_auth_admin;
grant all on table public.profiles to supabase_auth_admin;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- 4. Policy INSERT untuk profiles (trigger + user baru)
drop policy if exists "enable insert for auth trigger" on public.profiles;
create policy "enable insert for auth trigger"
  on public.profiles
  for insert
  to authenticated, service_role
  with check (true);

-- 5. (Opsional) Kalau masih error, jalankan baris ini saja:
-- alter table public.profiles disable row level security;
