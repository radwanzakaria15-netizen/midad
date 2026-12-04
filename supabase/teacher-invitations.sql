-- Remove teacher invitation-code requirement. Run once in Supabase SQL Editor.
begin;
create or replace function public.handle_new_midad_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
 insert into public.profiles(id,full_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',''))
 on conflict(id) do nothing;
 return new;
end;
$$;
drop function if exists public.create_midad_teacher_invite();
drop table if exists public.teacher_invites;
commit;
