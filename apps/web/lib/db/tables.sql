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
