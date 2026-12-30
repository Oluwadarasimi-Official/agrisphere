-- ============================================================
-- AgriSphere: fix "Database error saving new user" on signup
-- Run this in Supabase Dashboard > SQL Editor > New query > Run
-- ============================================================

create or replace function public.as_handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role text := lower(coalesce(new.raw_user_meta_data->>'role', 'buyer'));
begin
  if v_role not in ('farmer','trader','buyer','technician','admin') then
    v_role := 'buyer';
  end if;
  insert into public.as_profiles(id, email, full_name, role)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          v_role)
  on conflict (id) do nothing;
  insert into public.as_private_contacts(user_id, email, phone)
  values (new.id, new.email, new.raw_user_meta_data->>'phone')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists as_on_auth_user_created on auth.users;
create trigger as_on_auth_user_created
  after insert on auth.users for each row execute function public.as_handle_new_user();
