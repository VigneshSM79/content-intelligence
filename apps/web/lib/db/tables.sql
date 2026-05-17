create table if not exists research_results (
  id bigint generated always as identity primary key,
  type text not null,
  keyword text not null,
  command text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists competitors (
  id bigint generated always as identity primary key,
  name text not null,
  platform text not null,
  account_id text,
  meta_page_id text,
  tracked_since timestamptz not null default now()
);

create table if not exists content_ideas (
  id bigint generated always as identity primary key,
  title text not null,
  source text not null,
  validation_score int,
  status text not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  channel_name text,
  source_video_id text,
  source_url text,
  outlier_score numeric,
  my_angle text,
  hook_style text,
  format text,
  idea_card jsonb,
  source_platform text,
  video_views bigint,
  channel_subscribers bigint
);

create table if not exists weekly_plans (
  id bigint generated always as identity primary key,
  week_start date not null,
  plan_data jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- AI Signal: daily snapshots of the Discover feed
-- ---------------------------------------------------------------------------

create table if not exists feed_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null,
  angle text not null,              -- 'all' | 'news' | 'money' | 'tutorials' | 'culture'
  time_window text not null,        -- '7d' | '30d' (avoid reserved word "window")
  video_count int not null default 0,
  created_at timestamptz not null default now(),
  unique (snapshot_date, angle, time_window)
);

create index if not exists feed_snapshots_date_idx
  on feed_snapshots (snapshot_date desc);

create table if not exists feed_snapshot_videos (
  id bigint generated always as identity primary key,
  snapshot_id uuid not null references feed_snapshots(id) on delete cascade,
  rank int not null,
  video_id text not null,
  title text not null,
  channel text not null,
  subscriber_count bigint not null,
  channel_subscribers text not null,
  view_count bigint not null,
  views text not null,
  outlier_score_num real not null,
  outlier_score text not null,
  published text not null,
  url text not null,
  thumbnail text,
  angle text not null,
  format text not null,             -- 'short' | 'longform'
  unique (snapshot_id, video_id)
);

create index if not exists feed_snapshot_videos_snapshot_idx
  on feed_snapshot_videos (snapshot_id, rank);

-- RLS: publicly readable, writes only via service role (which bypasses RLS)
alter table feed_snapshots         enable row level security;
alter table feed_snapshot_videos   enable row level security;

drop policy if exists "feed_snapshots are publicly readable"       on feed_snapshots;
drop policy if exists "feed_snapshot_videos are publicly readable" on feed_snapshot_videos;

create policy "feed_snapshots are publicly readable"
  on feed_snapshots for select using (true);

create policy "feed_snapshot_videos are publicly readable"
  on feed_snapshot_videos for select using (true);
