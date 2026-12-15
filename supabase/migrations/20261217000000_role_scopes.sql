create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.can_moderate()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = (select auth.uid())
      and role in ('admin', 'moderator')
  );
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.can_moderate() from public, anon;
grant execute on function public.is_admin(), public.can_moderate() to authenticated, service_role;

drop policy "Admins can read profiles for support and moderation" on public.profiles;
drop policy "Users can read own profile" on public.profiles;
create policy "Users and moderators can read profile records" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.can_moderate());
revoke select on public.profiles from authenticated;
grant select (id, full_name, business_name) on public.profiles to authenticated;

drop policy "Admins can read sellers for review" on public.sellers;
create policy "Moderators can read sellers for review" on public.sellers
  for select to authenticated using (public.can_moderate());

drop policy "Admins can read seller profiles for review" on public.seller_public_profiles;
create policy "Moderators can read seller profiles for review" on public.seller_public_profiles
  for select to authenticated using (public.can_moderate());

drop policy "Admins can read listings for moderation" on public.listings;
create policy "Moderators can read listings for moderation" on public.listings
  for select to authenticated using (public.can_moderate());

drop policy "Admins can read listing images for moderation" on public.listing_images;
create policy "Moderators can read listing images for moderation" on public.listing_images
  for select to authenticated using (public.can_moderate());

drop policy "Admins can read chat moderation queue" on public.messages;
create policy "Moderators can read chat moderation queue" on public.messages
  for select to authenticated
  using (
    public.is_admin()
    or (
      public.can_moderate()
      and message_type in ('image', 'voice')
      and moderation_status = 'pending'
    )
  );

drop policy "Admins can read roles" on public.admin_roles;
create policy "Users can read own administrative role" on public.admin_roles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins can read all administrative roles" on public.admin_roles
  for select to authenticated using (public.is_admin());

drop policy "Authorized chat participants and moderators can read attachments" on storage.objects;
create policy "Authorized chat participants and moderators can read attachments" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
      or (
        public.can_moderate()
        and exists (
          select 1 from public.messages m
          where m.attachment_path = name
            and m.message_type in ('image', 'voice')
            and m.moderation_status = 'pending'
        )
      )
      or exists (
        select 1
        from public.messages m
        join public.conversations c on c.id = m.conversation_id
        where m.attachment_path = name
          and (
            m.sender_id = (select auth.uid())
            or (
              m.moderation_status = 'approved'
              and (c.buyer_id = (select auth.uid()) or c.seller_id = (select auth.uid()))
            )
          )
      )
    )
  );

create or replace function public.review_chat_attachment(p_message_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_moderate() then
    raise exception 'Moderator access is required' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Invalid moderation status' using errcode = '22023';
  end if;

  update public.messages
  set moderation_status = p_status
  where id = p_message_id
    and message_type in ('image', 'voice')
    and moderation_status = 'pending';
  if not found then
    raise exception 'Attachment is not awaiting review' using errcode = 'P0002';
  end if;

  insert into public.audit_logs (actor_id, action, resource_type, resource_id)
  values (
    (select auth.uid()),
    case when p_status = 'approved' then 'chat_attachment.approved' else 'chat_attachment.rejected' end,
    'message',
    p_message_id::text
  );
  return p_message_id;
end;
$$;

create or replace function public.review_listing(p_listing_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_moderate() then
    raise exception 'Moderator access is required' using errcode = '42501';
  end if;
  if p_status not in ('published', 'rejected') then
    raise exception 'Invalid listing review status' using errcode = '22023';
  end if;

  update public.listings
  set status = p_status
  where id = p_listing_id and status = 'pending_review';
  if not found then
    raise exception 'Listing was not awaiting review' using errcode = 'P0002';
  end if;

  insert into public.audit_logs (actor_id, action, resource_type, resource_id)
  values (
    (select auth.uid()),
    case when p_status = 'published' then 'listing.approved' else 'listing.rejected' end,
    'listing',
    p_listing_id::text
  );
  return p_listing_id;
end;
$$;

create or replace function public.review_seller(p_user_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_moderate() then
    raise exception 'Moderator access is required' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid seller review status' using errcode = '22023';
  end if;

  update public.sellers
  set status = p_status
  where user_id = p_user_id and status = 'pending';
  if not found then
    raise exception 'Seller was not awaiting review' using errcode = 'P0002';
  end if;

  insert into public.audit_logs (actor_id, action, resource_type, resource_id)
  values (
    (select auth.uid()),
    case when p_status = 'active' then 'seller.approved' else 'seller.suspended' end,
    'seller',
    p_user_id::text
  );
  return p_user_id;
end;
$$;
