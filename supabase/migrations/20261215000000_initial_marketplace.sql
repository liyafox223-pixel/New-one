create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text,
  business_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  terms_version text not null,
  accepted_at timestamptz not null default timezone('utc', now())
);
create index terms_acceptances_user_idx on public.terms_acceptances (user_id, accepted_at desc);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

insert into public.categories (slug, name, description) values
  ('instagram', 'Instagram', 'Instagram accounts and creator assets'),
  ('tiktok', 'TikTok', 'TikTok accounts and creator assets'),
  ('facebook', 'Facebook', 'Facebook pages and related assets'),
  ('youtube', 'YouTube', 'YouTube channels and creator assets'),
  ('telegram', 'Telegram', 'Telegram channels and groups'),
  ('x-twitter', 'X / Twitter', 'X accounts and related digital assets'),
  ('snapchat', 'Snapchat', 'Snapchat accounts and creator assets'),
  ('other', 'Other digital products', 'Other permitted digital products')
on conflict (slug) do nothing;

create table public.sellers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.seller_public_profiles (
  user_id uuid primary key references public.sellers(user_id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (char_length(display_name) between 2 and 120),
  about text not null default '' check (char_length(about) <= 3000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(user_id),
  category_id uuid not null references public.categories(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 5 and 140),
  description text not null check (char_length(description) between 20 and 10000),
  price_ngn numeric(14, 2) not null check (price_ngn > 0),
  image_url text,
  specifications jsonb not null default '{}'::jsonb,
  availability text not null default 'available'
    check (availability in ('available', 'unavailable')),
  delivery_information text not null default '',
  status text not null default 'pending_review'
    check (status in ('draft', 'pending_review', 'published', 'rejected', 'suspended', 'sold', 'archived')),
  seo_title text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 170),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index listings_public_category_created_idx
  on public.listings (category_id, created_at desc)
  where status = 'published' and availability = 'available';
create index listings_public_price_idx
  on public.listings (price_ngn)
  where status = 'published' and availability = 'available';
create index listings_seller_status_idx on public.listings (seller_id, status);

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  sort_order smallint not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default timezone('utc', now())
);
create index listing_images_listing_order_idx on public.listing_images (listing_id, sort_order);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique default encode(gen_random_bytes(12), 'hex'),
  guest_email text,
  buyer_id uuid references public.profiles(id),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'payment_processing', 'paid', 'awaiting_seller', 'processing', 'delivered', 'under_inspection', 'completed', 'disputed', 'refunded', 'cancelled')),
  currency char(3) not null default 'NGN' check (currency = 'NGN'),
  subtotal_ngn numeric(14, 2) not null check (subtotal_ngn > 0),
  buyer_commission_rate numeric(5, 4) not null check (buyer_commission_rate between 0 and 1),
  buyer_commission_ngn numeric(14, 2) not null check (buyer_commission_ngn >= 0),
  seller_commission_rate numeric(5, 4) not null check (seller_commission_rate between 0 and 1),
  seller_commission_ngn numeric(14, 2) not null check (seller_commission_ngn >= 0),
  delivery_fee_ngn numeric(14, 2) not null default 0 check (delivery_fee_ngn >= 0),
  total_due_ngn numeric(14, 2) not null check (total_due_ngn >= subtotal_ngn),
  inspection_deadline timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (buyer_id is not null or guest_email is not null)
);
create index orders_buyer_created_idx on public.orders (buyer_id, created_at desc);
create index orders_status_created_idx on public.orders (status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  listing_id uuid not null references public.listings(id) on delete restrict,
  seller_id uuid not null references public.sellers(user_id) on delete restrict,
  product_title text not null,
  unit_price_ngn numeric(14, 2) not null check (unit_price_ngn > 0),
  seller_commission_ngn numeric(14, 2) not null check (seller_commission_ngn >= 0),
  seller_proceeds_ngn numeric(14, 2) not null check (seller_proceeds_ngn >= 0),
  created_at timestamptz not null default timezone('utc', now())
);
create index order_items_seller_idx on public.order_items (seller_id, created_at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider text not null,
  provider_reference text not null unique,
  idempotency_key text not null unique,
  amount_ngn numeric(14, 2) not null check (amount_ngn > 0),
  currency char(3) not null check (currency = 'NGN'),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'successful', 'failed', 'reversed')),
  provider_payload jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index payments_order_created_idx on public.payments (order_id, created_at desc);

create table public.escrow_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  provider text not null,
  provider_reference text not null unique,
  amount_ngn numeric(14, 2) not null check (amount_ngn > 0),
  status text not null
    check (status in ('awaiting_funds', 'held', 'release_pending', 'released', 'refund_pending', 'refunded', 'disputed')),
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.wallets (
  seller_id uuid primary key references public.sellers(user_id) on delete restrict,
  available_ngn numeric(14, 2) not null default 0 check (available_ngn >= 0),
  pending_ngn numeric(14, 2) not null default 0 check (pending_ngn >= 0),
  total_earned_ngn numeric(14, 2) not null default 0 check (total_earned_ngn >= 0),
  total_withdrawn_ngn numeric(14, 2) not null default 0 check (total_withdrawn_ngn >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(user_id) on delete restrict,
  reference text not null unique,
  amount_ngn numeric(14, 2) not null check (amount_ngn <> 0),
  entry_type text not null check (entry_type in ('sale_pending', 'sale_released', 'withdrawal', 'refund', 'adjustment')),
  status text not null check (status in ('pending', 'posted', 'reversed', 'failed')),
  order_id uuid references public.orders(id) on delete restrict,
  withdrawal_id uuid,
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);
create index wallet_ledger_seller_created_idx on public.wallet_ledger (seller_id, created_at desc);

create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(user_id) on delete cascade,
  bank_code text not null,
  account_number_encrypted text not null,
  account_name text,
  provider_recipient_code text,
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(user_id) on delete restrict,
  bank_account_id uuid not null references public.bank_accounts(id) on delete restrict,
  reference text not null unique,
  amount_ngn numeric(14, 2) not null check (amount_ngn > 0),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'successful', 'failed', 'reversed')),
  provider_reference text unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
alter table public.wallet_ledger
  add constraint wallet_ledger_withdrawal_fk
  foreign key (withdrawal_id) references public.withdrawals(id) on delete restrict;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete restrict,
  order_id uuid references public.orders(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.sellers(user_id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'closed', 'disputed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);
create index conversations_buyer_updated_idx on public.conversations (buyer_id, updated_at desc);
create index conversations_seller_updated_idx on public.conversations (seller_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  recipient_id uuid not null references public.profiles(id) on delete restrict,
  body text check (body is null or char_length(body) between 1 and 5000),
  message_type text not null default 'text' check (message_type in ('text', 'image', 'voice')),
  moderation_status text not null default 'approved' check (moderation_status in ('pending', 'approved', 'rejected')),
  attachment_path text unique,
  attachment_content_type text,
  attachment_size_bytes integer check (attachment_size_bytes is null or attachment_size_bytes between 1 and 4194304),
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  check (sender_id <> recipient_id),
  check (
    (message_type = 'text' and body is not null and attachment_path is null and moderation_status = 'approved')
    or (message_type in ('image', 'voice') and attachment_path is not null and attachment_content_type is not null and attachment_size_bytes is not null)
  )
);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index messages_recipient_unread_idx on public.messages (recipient_id, created_at desc) where read_at is null and moderation_status = 'approved';
create index messages_pending_moderation_idx on public.messages (created_at) where moderation_status = 'pending';
create index messages_sender_rate_idx on public.messages (sender_id, created_at desc);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.sellers(user_id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 5 and 3000),
  seller_response text check (seller_response is null or char_length(seller_response) <= 3000),
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index reviews_seller_created_idx on public.reviews (seller_id, created_at desc) where status = 'published';

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  opened_by uuid references public.profiles(id) on delete restrict,
  reason text not null check (char_length(reason) between 10 and 3000),
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved_buyer', 'resolved_seller', 'closed')),
  resolution text,
  resolved_by uuid references public.profiles(id) on delete restrict,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.dispute_evidence (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  payment_id uuid not null references public.payments(id) on delete restrict,
  reference text not null unique,
  amount_ngn numeric(14, 2) not null check (amount_ngn > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'successful', 'failed')),
  provider_reference text unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) <= 1000),
  href text,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

create table public.admin_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin', 'moderator', 'support')),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('page', 'listing', 'category', 'seller', 'blog')),
  resource_id text not null,
  title text,
  description text,
  canonical_url text,
  noindex boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (resource_type, resource_id)
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 5 and 180),
  excerpt text not null default '',
  body text not null,
  featured_image_path text,
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'archived')),
  scheduled_for timestamptz,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  canonical_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index blog_posts_published_idx on public.blog_posts (published_at desc) where status = 'published';

create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);
create table public.blog_post_categories (
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  category_id uuid not null references public.blog_categories(id) on delete cascade,
  primary key (post_id, category_id)
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  guest_email text,
  subject text not null check (char_length(subject) between 5 and 180),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (user_id is not null or guest_email is not null)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_resource_idx on public.audit_logs (resource_type, resource_id);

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
      and role in ('admin', 'moderator')
  );
$$;

create or replace function public.contains_contact_details(p_body text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with normalized as (
    select translate(
      coalesce(p_body, ''),
      chr(8203) || chr(8204) || chr(8205) || chr(65279),
      ''
    ) as body
  )
  select coalesce(
    body ~* '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}'
    or body ~* '(https?://|www[.]|wa[.]me|t[.]me|linktr[.]ee|instagram[.]com|facebook[.]com|tiktok[.]com|telegram[.]me)'
    or body ~* '(^|[^[:alnum:]])@[[:alnum:]_.]{3,}'
    or body ~* '(whats[[:space:]]?app|telegram|email me|call me|text me|dm me|my (phone|number|email)|contact me)'
    or body ~ '[+]?[0-9]([[:space:]()./-]*[0-9]){9,14}',
    false
  )
  from normalized;
$$;
revoke all on function public.contains_contact_details(text) from public, anon, authenticated;

create or replace function public.get_or_create_conversation(p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  listing_seller_id uuid;
  conversation_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in to message a seller' using errcode = '42501';
  end if;

  select seller_id into listing_seller_id
  from public.listings
  where id = p_listing_id
    and status = 'published'
    and availability = 'available';
  if listing_seller_id is null then
    raise exception 'Listing is unavailable' using errcode = 'P0002';
  end if;
  if listing_seller_id = current_user_id then
    raise exception 'You cannot start a conversation with yourself' using errcode = '42501';
  end if;

  insert into public.conversations (listing_id, buyer_id, seller_id)
  values (p_listing_id, current_user_id, listing_seller_id)
  on conflict (listing_id, buyer_id) do nothing;

  select id into conversation_id
  from public.conversations
  where listing_id = p_listing_id and buyer_id = current_user_id;
  return conversation_id;
end;
$$;
revoke all on function public.get_or_create_conversation(uuid) from public, anon;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;

create or replace function public.send_chat_text(p_conversation_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  target_user_id uuid;
  message_id uuid;
  cleaned_body text := btrim(p_body);
begin
  if current_user_id is null then
    raise exception 'Sign in to send messages' using errcode = '42501';
  end if;
  if cleaned_body is null or char_length(cleaned_body) not between 1 and 2000 then
    raise exception 'Message must contain 1 to 2000 characters' using errcode = '22023';
  end if;
  if public.contains_contact_details(cleaned_body) then
    raise exception 'Contact details and off-platform links are not allowed in chat' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(current_user_id::text, 0));
  if (
    select count(*) from public.messages
    where sender_id = current_user_id
      and created_at > now() - interval '1 minute'
  ) >= 12 then
    raise exception 'Please wait before sending more messages' using errcode = 'P0001';
  end if;

  select case
    when buyer_id = current_user_id then seller_id
    when seller_id = current_user_id then buyer_id
  end into target_user_id
  from public.conversations
  where id = p_conversation_id and status = 'active';
  if target_user_id is null then
    raise exception 'Conversation is unavailable' using errcode = '42501';
  end if;

  insert into public.messages (conversation_id, sender_id, recipient_id, body)
  values (p_conversation_id, current_user_id, target_user_id, cleaned_body)
  returning id into message_id;

  update public.conversations set updated_at = now()
  where id = p_conversation_id;
  return message_id;
end;
$$;
revoke all on function public.send_chat_text(uuid, text) from public, anon;
grant execute on function public.send_chat_text(uuid, text) to authenticated;

create or replace function public.create_chat_media_message(
  p_conversation_id uuid,
  p_sender_id uuid,
  p_message_type text,
  p_body text,
  p_attachment_path text,
  p_content_type text,
  p_size_bytes integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := p_sender_id;
  target_user_id uuid;
  message_id uuid;
begin
  if (select auth.role()) <> 'service_role' or current_user_id is null then
    raise exception 'Trusted server context is required for attachment messages' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(current_user_id::text, 0));
  if (
    select count(*) from public.messages
    where sender_id = current_user_id
      and created_at > now() - interval '1 minute'
  ) >= 12 then
    raise exception 'Please wait before sending more messages' using errcode = 'P0001';
  end if;
  if p_message_type not in ('image', 'voice') then
    raise exception 'Unsupported attachment type' using errcode = '22023';
  end if;
  if p_body is not null and char_length(btrim(p_body)) > 2000 then
    raise exception 'Caption is too long' using errcode = '22023';
  end if;
  if p_body is not null and public.contains_contact_details(p_body) then
    raise exception 'Contact details and off-platform links are not allowed in chat' using errcode = '22023';
  end if;
  if p_attachment_path !~ (
    '^' || p_conversation_id::text || '/' || current_user_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp|webm|ogg|mp4|mp3|wav)$'
  ) then
    raise exception 'Invalid attachment path' using errcode = '22023';
  end if;
  if p_message_type = 'image'
    and (p_content_type not in ('image/jpeg', 'image/png', 'image/webp') or p_size_bytes not between 1 and 4194304) then
    raise exception 'Unsupported image' using errcode = '22023';
  end if;
  if p_message_type = 'voice'
    and (p_content_type not in ('audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav') or p_size_bytes not between 1 and 4194304) then
    raise exception 'Unsupported voice note' using errcode = '22023';
  end if;

  select case
    when buyer_id = current_user_id then seller_id
    when seller_id = current_user_id then buyer_id
  end into target_user_id
  from public.conversations
  where id = p_conversation_id and status = 'active';
  if target_user_id is null then
    raise exception 'Conversation is unavailable' using errcode = '42501';
  end if;

  insert into public.messages (
    conversation_id, sender_id, recipient_id, body, message_type,
    moderation_status, attachment_path, attachment_content_type, attachment_size_bytes
  )
  values (
    p_conversation_id, current_user_id, target_user_id, nullif(btrim(p_body), ''),
    p_message_type, 'pending', p_attachment_path, p_content_type, p_size_bytes
  )
  returning id into message_id;

  update public.conversations set updated_at = now()
  where id = p_conversation_id;
  return message_id;
end;
$$;
revoke all on function public.create_chat_media_message(uuid, uuid, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.create_chat_media_message(uuid, uuid, text, text, text, text, integer) to service_role;

create or replace function public.discard_pending_chat_message(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.messages
  where id = p_message_id
    and sender_id = (select auth.uid())
    and moderation_status = 'pending';
end;
$$;
revoke all on function public.discard_pending_chat_message(uuid) from public, anon;
grant execute on function public.discard_pending_chat_message(uuid) to authenticated;

create or replace function public.review_chat_attachment(p_message_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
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
revoke all on function public.review_chat_attachment(uuid, text) from public, anon;
grant execute on function public.review_chat_attachment(uuid, text) to authenticated;

create or replace function public.review_listing(p_listing_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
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
revoke all on function public.review_listing(uuid, text) from public, anon;
grant execute on function public.review_listing(uuid, text) to authenticated;

create or replace function public.review_seller(p_user_id uuid, p_status text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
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
revoke all on function public.review_seller(uuid, text) from public, anon;
grant execute on function public.review_seller(uuid, text) to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'account_type' in ('seller', 'buyer')
    and new.raw_user_meta_data ->> 'terms_accepted' is distinct from 'true' then
    raise exception 'Seller terms must be accepted before registration';
  end if;

  insert into public.profiles (id, full_name, phone, business_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'New member'),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'business_name', '')
  );
  if new.raw_user_meta_data ->> 'account_type' = 'seller' then
    insert into public.sellers (user_id) values (new.id);
    insert into public.seller_public_profiles (user_id, slug, display_name)
    values (
      new.id,
      coalesce(
        nullif(trim(both '-' from regexp_replace(lower(new.raw_user_meta_data ->> 'full_name'), '[^a-z0-9]+', '-', 'g')), ''),
        'seller'
      ) || '-' || left(new.id::text, 8),
      coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Seller')
    );
  end if;
  if new.raw_user_meta_data ->> 'account_type' in ('seller', 'buyer') then
    insert into public.terms_acceptances (user_id, terms_version)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'terms_version', 'unknown'));
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'sellers', 'listings', 'orders', 'payments', 'escrow_transactions', 'conversations',
    'wallets', 'withdrawals', 'reviews', 'disputes', 'refunds', 'notifications',
    'platform_settings', 'seo_metadata', 'blog_posts', 'support_tickets'
  ] loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name, table_name
    );
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.terms_acceptances enable row level security;
alter table public.categories enable row level security;
alter table public.sellers enable row level security;
alter table public.seller_public_profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.escrow_transactions enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.withdrawals enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.disputes enable row level security;
alter table public.dispute_evidence enable row level security;
alter table public.refunds enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_roles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.seo_metadata enable row level security;
alter table public.conversations enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_categories enable row level security;
alter table public.blog_post_categories enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;

create policy "Public can read active categories" on public.categories
  for select using (is_active);
create policy "Public can read published available listings" on public.listings
  for select using (status = 'published' and availability = 'available');
create policy "Public can read images of published listings" on public.listing_images
  for select using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.status = 'published' and l.availability = 'available'
    )
  );
create policy "Sellers can read own listing images" on public.listing_images
  for select to authenticated using (
    exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select auth.uid()))
  );
create policy "Sellers can add own listing images" on public.listing_images
  for insert to authenticated with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.seller_id = (select auth.uid())
        and l.status in ('draft', 'pending_review')
    )
  );
create policy "Sellers can remove own listing images" on public.listing_images
  for delete to authenticated using (
    exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select auth.uid()))
  );
create policy "Sellers can read own listings" on public.listings
  for select to authenticated using (seller_id = (select auth.uid()));
create policy "Active sellers can submit listings for review" on public.listings
  for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status in ('draft', 'pending_review')
    and exists (select 1 from public.sellers s where s.user_id = (select auth.uid()) and s.status = 'active')
  );
create policy "Sellers can edit own unsold listings" on public.listings
  for update to authenticated
  using (seller_id = (select auth.uid()) and status not in ('sold', 'archived'))
  with check (
    seller_id = (select auth.uid())
    and status in ('draft', 'pending_review', 'archived')
    and exists (select 1 from public.sellers s where s.user_id = (select auth.uid()) and s.status = 'active')
  );
create policy "Users can read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Users can update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy "Admins can read profiles for support and moderation" on public.profiles
  for select to authenticated using (public.is_admin());
create policy "Users can read own terms acceptances" on public.terms_acceptances
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Public seller profiles are limited to active status" on public.sellers
  for select using (status = 'active' or user_id = (select auth.uid()));
create policy "Public can read active seller profiles" on public.seller_public_profiles
  for select using (
    exists (
      select 1 from public.sellers s
      where s.user_id = seller_public_profiles.user_id and s.status = 'active'
    )
    or seller_public_profiles.user_id = (select auth.uid())
  );
create policy "Sellers can update own public profile" on public.seller_public_profiles
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Seller can read own wallet" on public.wallets
  for select to authenticated using (seller_id = (select auth.uid()));
create policy "Seller can read own wallet ledger" on public.wallet_ledger
  for select to authenticated using (seller_id = (select auth.uid()));
create policy "Admins can read wallet ledger" on public.wallet_ledger
  for select to authenticated using (public.is_admin());
create policy "Seller can read own bank accounts" on public.bank_accounts
  for select to authenticated using (seller_id = (select auth.uid()));
create policy "Seller can read own withdrawals" on public.withdrawals
  for select to authenticated using (seller_id = (select auth.uid()));
create policy "Participants can read conversations" on public.conversations
  for select to authenticated
  using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()));
create policy "Participants can read approved messages and own pending messages" on public.messages
  for select to authenticated
  using (
    (moderation_status = 'approved' or sender_id = (select auth.uid()))
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = (select auth.uid()) or c.seller_id = (select auth.uid()))
    )
  );
create policy "Admins can read chat moderation queue" on public.messages
  for select to authenticated using (public.is_admin());
create policy "Participants can mark approved messages read" on public.messages
  for update to authenticated
  using (
    moderation_status = 'approved'
    and recipient_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = (select auth.uid()) or c.seller_id = (select auth.uid()))
    )
  )
  with check (
    moderation_status = 'approved'
    and recipient_id = (select auth.uid())
  );
create policy "Public can read visible reviews" on public.reviews
  for select using (status = 'published');
create policy "Buyer can read own reviews" on public.reviews
  for select to authenticated using (buyer_id = (select auth.uid()));
create policy "Users can read own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users can mark own notifications read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Public can read published blog posts" on public.blog_posts
  for select using (status = 'published' and published_at <= timezone('utc', now()));
create policy "Public can read blog categories" on public.blog_categories
  for select using (true);
create policy "Public can read published blog post categories" on public.blog_post_categories
  for select using (
    exists (select 1 from public.blog_posts p where p.id = post_id and p.status = 'published')
  );

create policy "Admins can manage categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read sellers for review" on public.sellers
  for select to authenticated using (public.is_admin());
create policy "Admins can read seller profiles for review" on public.seller_public_profiles
  for select to authenticated using (public.is_admin());
create policy "Admins can read listings for moderation" on public.listings
  for select to authenticated using (public.is_admin());
create policy "Admins can read listing images for moderation" on public.listing_images
  for select to authenticated using (public.is_admin());
create policy "Admins can manage orders" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage order items" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read payments" on public.payments
  for select to authenticated using (public.is_admin());
create policy "Admins can read escrow records" on public.escrow_transactions
  for select to authenticated using (public.is_admin());
create policy "Admins can manage wallets" on public.wallets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage bank accounts" on public.bank_accounts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage withdrawals" on public.withdrawals
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read conversations" on public.conversations
  for select to authenticated using (public.is_admin());
create policy "Admins can manage reviews" on public.reviews
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage disputes" on public.disputes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage dispute evidence" on public.dispute_evidence
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage refunds" on public.refunds
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read roles" on public.admin_roles
  for select to authenticated using (public.is_admin());
create policy "Admins can manage settings" on public.platform_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage SEO metadata" on public.seo_metadata
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage blog posts" on public.blog_posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage blog categories" on public.blog_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can manage blog post categories" on public.blog_post_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Ticket owners can read own tickets" on public.support_tickets
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Authenticated users can create own tickets" on public.support_tickets
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Admins can manage support tickets" on public.support_tickets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read audit logs" on public.audit_logs
  for select to authenticated using (public.is_admin());

revoke all on public.payments, public.escrow_transactions, public.wallet_ledger,
  public.withdrawals, public.refunds, public.audit_logs from anon, authenticated;
grant select on public.categories, public.listings, public.listing_images,
  public.blog_posts, public.blog_categories, public.blog_post_categories, public.reviews to anon;
grant select on public.categories to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select, insert, delete on public.listing_images to authenticated;
grant select, update on public.sellers to authenticated;
grant select on public.admin_roles to authenticated;
grant select on public.sellers, public.wallets, public.wallet_ledger, public.bank_accounts,
  public.withdrawals, public.notifications, public.messages, public.conversations, public.reviews,
  public.terms_acceptances to authenticated;
grant select on public.seller_public_profiles to anon;
grant select on public.seller_public_profiles to authenticated;
grant update (display_name, about) on public.seller_public_profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update (read_at) on public.messages to authenticated;
grant insert on public.support_tickets to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-attachments', 'chat-attachments', false, 4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view listing images" on storage.objects
  for select using (bucket_id = 'listing-images');
create policy "Sellers can upload to own listing image folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Conversation participants can upload private chat attachments" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.conversations c
      where c.id::text = (storage.foldername(name))[1]
        and c.status = 'active'
        and (c.buyer_id = (select auth.uid()) or c.seller_id = (select auth.uid()))
    )
    and exists (
      select 1 from public.messages m
      where m.attachment_path = name
        and m.sender_id = (select auth.uid())
        and m.moderation_status = 'pending'
    )
  );
create policy "Authorized chat participants and moderators can read attachments" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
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
create policy "Senders can delete their own chat attachments" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
create policy "Sellers can remove own listing images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
