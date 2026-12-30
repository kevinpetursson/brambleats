-- Brambleats initial schema. Apply later in the Supabase SQL editor.

create extension if not exists "pgcrypto";

create type staff_level as enum ('member', 'helper', 'lead', 'admin', 'owner');
create type helper_scope as enum ('recipe_reviewer', 'community_moderator', 'store_steward', 'support_helper');
create type recipe_status as enum ('draft', 'pending', 'published', 'rejected', 'changes_requested');
create type review_status as enum ('pending', 'validated', 'sent_back');
create type grocery_arrangement as enum ('category', 'aisle', 'recipe', 'az');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null,
  setup_complete boolean not null default false,
  created_at timestamptz not null default now()
);

create table household_preferences (
  user_id uuid primary key references profiles (id) on delete cascade,
  household_size int not null default 4,
  plan_days int not null default 7 check (plan_days between 1 and 31),
  leftovers boolean not null default true,
  likes text[] not null default '{}',
  dislikes text[] not null default '{}',
  arrangement grocery_arrangement not null default 'category',
  selected_store_id uuid,
  selected_location_id uuid,
  calendar_provider text
);

create table dietary_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  rule text not null
);

create table staff_roles (
  user_id uuid primary key references profiles (id) on delete cascade,
  level staff_level not null default 'member'
);

create table helper_scopes (
  user_id uuid not null references profiles (id) on delete cascade,
  scope helper_scope not null,
  primary key (user_id, scope)
);

create table role_assignment_history (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references profiles (id),
  target_user_id uuid not null references profiles (id),
  action text not null,
  created_at timestamptz not null default now()
);

create table stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status review_status not null default 'pending',
  review_note text
);

create table store_locations (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores (id) on delete cascade,
  label text not null,
  city text not null
);

create table aisle_orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores (id) on delete cascade,
  location_id uuid references store_locations (id) on delete cascade,
  aisles jsonb not null,
  status review_status not null default 'pending'
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  source_url text,
  source_name text,
  servings int not null default 4,
  prep_minutes int not null default 0,
  cook_minutes int not null default 0,
  tags text[] not null default '{}',
  course text not null default 'main',
  status recipe_status not null default 'pending',
  author_id uuid references profiles (id),
  review_note text,
  created_at timestamptz not null default now()
);

create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  name text not null,
  quantity numeric not null,
  unit text not null,
  category text not null,
  package_size numeric,
  package_unit text,
  package_label text,
  sort_order int not null default 0
);

create table recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  body text not null,
  sort_order int not null default 0
);

create table recipe_images (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  storage_path text not null
);

create table recipe_ratings (
  user_id uuid not null references profiles (id) on delete cascade,
  recipe_id uuid not null references recipes (id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table recipe_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  recipe_id uuid not null references recipes (id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  reported boolean not null default false,
  created_at timestamptz not null default now()
);

create table pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  quantity numeric not null,
  unit text not null
);

create table meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  start_date date not null,
  days int not null,
  created_at timestamptz not null default now()
);

create table planned_meals (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references meal_plans (id) on delete cascade,
  day_index int not null,
  planned_date date not null,
  recipe_id uuid not null references recipes (id),
  side_recipe_ids uuid[] not null default '{}',
  previous_meals jsonb not null default '[]',
  slot text not null default 'dinner',
  leftover boolean not null default false,
  servings int not null default 4
);

create table meal_declines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  plan_id uuid not null references meal_plans (id) on delete cascade,
  meal_id uuid not null references planned_meals (id) on delete cascade,
  recipe_id uuid not null references recipes (id),
  reason text not null,
  note text,
  created_at timestamptz not null default now()
);

create table meal_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  recipe_id uuid not null references recipes (id),
  planned_date date not null,
  created_at timestamptz not null default now()
);

create table grocery_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  plan_id uuid not null references meal_plans (id) on delete cascade,
  arrangement grocery_arrangement not null default 'category',
  updated_at timestamptz not null default now()
);

create table grocery_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references grocery_lists (id) on delete cascade,
  name text not null,
  quantity numeric not null,
  unit text not null,
  display_quantity text not null,
  category text not null,
  aisle text,
  checked boolean not null default false,
  custom boolean not null default false
);

create or replace function current_level()
returns staff_level
language sql
stable
as $$
  select coalesce((select level from staff_roles where user_id = auth.uid()), 'member');
$$;

create or replace function has_scope(needed helper_scope)
returns boolean
language sql
stable
as $$
  select current_level() in ('lead', 'admin', 'owner')
    or exists (
      select 1 from helper_scopes
      where user_id = auth.uid() and scope = needed
    );
$$;

alter table profiles enable row level security;
alter table household_preferences enable row level security;
alter table dietary_rules enable row level security;
alter table staff_roles enable row level security;
alter table helper_scopes enable row level security;
alter table role_assignment_history enable row level security;
alter table stores enable row level security;
alter table store_locations enable row level security;
alter table aisle_orders enable row level security;
alter table recipes enable row level security;
alter table recipe_ingredients enable row level security;
alter table recipe_steps enable row level security;
alter table recipe_images enable row level security;
alter table recipe_ratings enable row level security;
alter table recipe_comments enable row level security;
alter table pantry_items enable row level security;
alter table meal_plans enable row level security;
alter table planned_meals enable row level security;
alter table meal_declines enable row level security;
alter table meal_history enable row level security;
alter table grocery_lists enable row level security;
alter table grocery_list_items enable row level security;

create policy "own profile" on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "staff read profiles" on profiles
  for select using (current_level() in ('admin', 'owner') or has_scope('support_helper'));

create policy "own preferences" on household_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own dietary rules" on dietary_rules
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "read staff roles" on staff_roles
  for select using (user_id = auth.uid() or current_level() in ('lead', 'admin', 'owner'));

create policy "lead assign helper roles" on staff_roles
  for all using (current_level() in ('lead', 'admin', 'owner'))
  with check (
    current_level() in ('admin', 'owner')
    or (current_level() = 'lead' and level in ('member', 'helper'))
  );

create policy "read helper scopes" on helper_scopes
  for select using (user_id = auth.uid() or current_level() in ('lead', 'admin', 'owner'));

create policy "lead assign scopes" on helper_scopes
  for all using (current_level() in ('lead', 'admin', 'owner'))
  with check (current_level() in ('lead', 'admin', 'owner'));

create policy "staff read role history" on role_assignment_history
  for select using (current_level() in ('lead', 'admin', 'owner'));

create policy "published recipes readable" on recipes
  for select using (status = 'published' or author_id = auth.uid() or has_scope('recipe_reviewer'));

create policy "submit recipes" on recipes
  for insert with check (author_id = auth.uid());

create policy "review recipes" on recipes
  for update using (has_scope('recipe_reviewer'));

create policy "recipe parts follow recipe" on recipe_ingredients
  for select using (
    exists (
      select 1 from recipes
      where recipes.id = recipe_id
        and (recipes.status = 'published' or recipes.author_id = auth.uid() or has_scope('recipe_reviewer'))
    )
  );

create policy "recipe steps follow recipe" on recipe_steps
  for select using (
    exists (
      select 1 from recipes
      where recipes.id = recipe_id
        and (recipes.status = 'published' or recipes.author_id = auth.uid() or has_scope('recipe_reviewer'))
    )
  );

create policy "recipe images follow recipe" on recipe_images
  for select using (
    exists (
      select 1 from recipes
      where recipes.id = recipe_id
        and (recipes.status = 'published' or recipes.author_id = auth.uid() or has_scope('recipe_reviewer'))
    )
  );

create policy "ratings readable" on recipe_ratings for select using (true);
create policy "own ratings" on recipe_ratings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "visible comments" on recipe_comments
  for select using (hidden = false or user_id = auth.uid() or has_scope('community_moderator'));

create policy "own comments" on recipe_comments
  for insert with check (user_id = auth.uid());

create policy "moderate comments" on recipe_comments
  for update using (has_scope('community_moderator'));

create policy "read stores" on stores for select using (true);
create policy "steward stores" on stores
  for all using (has_scope('store_steward') or current_level() in ('admin', 'owner'));

create policy "read locations" on store_locations for select using (true);
create policy "steward locations" on store_locations
  for all using (has_scope('store_steward') or current_level() in ('admin', 'owner'));

create policy "read aisles" on aisle_orders for select using (true);
create policy "steward aisles" on aisle_orders
  for all using (has_scope('store_steward') or current_level() in ('admin', 'owner'));

create policy "own pantry" on pantry_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own plans" on meal_plans
  for all using (user_id = auth.uid() or has_scope('support_helper'))
  with check (user_id = auth.uid());

create policy "own planned meals" on planned_meals
  for all using (
    exists (select 1 from meal_plans where meal_plans.id = plan_id and (meal_plans.user_id = auth.uid() or has_scope('support_helper')))
  );

create policy "own declines" on meal_declines
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own history" on meal_history
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own grocery lists" on grocery_lists
  for all using (user_id = auth.uid() or has_scope('support_helper'))
  with check (user_id = auth.uid());

create policy "own grocery items" on grocery_list_items
  for all using (
    exists (
      select 1 from grocery_lists
      where grocery_lists.id = list_id
        and (grocery_lists.user_id = auth.uid() or has_scope('support_helper'))
    )
  );
