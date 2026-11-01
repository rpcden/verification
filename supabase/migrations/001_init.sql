create table campaigns(
 id uuid primary key default gen_random_uuid(),
 name text not null, description text, image_url text,
 destination_url text not null default 'https://rpcden.divdev.in',
 sort_order int not null default 0, active boolean not null default true,
 starts_at timestamptz, ends_at timestamptz, created_at timestamptz default now());
create table sessions(
 id uuid primary key, device text, utm_source text, utm_medium text,
 utm_campaign text, utm_content text, created_at timestamptz default now());
create table events(
 id bigserial primary key, session_id uuid references sessions(id) on delete cascade,
 type text not null check(type in('page_view','selection','completed','destination_click','time_on_page')),
 campaign_id uuid references campaigns(id) on delete set null,
 value numeric, created_at timestamptz default now());
create index on events(type,created_at);
alter table campaigns enable row level security;
alter table sessions enable row level security;
alter table events enable row level security;
create policy "public read active" on campaigns for select using(active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now()));
create policy "admin all campaigns" on campaigns for all to authenticated using(true) with check(true);
create policy "admin read sessions" on sessions for select to authenticated using(true);
create policy "admin read events" on events for select to authenticated using(true);
insert into storage.buckets(id,name,public) values('creatives','creatives',true) on conflict do nothing;
create policy "public read creatives" on storage.objects for select using(bucket_id='creatives');
create policy "admin write creatives" on storage.objects for all to authenticated using(bucket_id='creatives') with check(bucket_id='creatives');
