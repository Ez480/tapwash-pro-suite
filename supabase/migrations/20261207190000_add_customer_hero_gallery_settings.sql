alter table public.site_settings
  add column if not exists customer_hero_images jsonb not null default '[]'::jsonb,
  add column if not exists customer_hero_interval_seconds integer not null default 5;

alter table public.site_settings
  drop constraint if exists site_settings_customer_hero_interval_seconds_check;

alter table public.site_settings
  add constraint site_settings_customer_hero_interval_seconds_check
  check (customer_hero_interval_seconds between 3 and 30);
