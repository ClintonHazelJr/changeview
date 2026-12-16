-- Change program toolkit: readiness, stakeholder sentiment and engagement,
-- training sessions, RAID log, benefit measures, client share links.
-- Additive only.

create table if not exists readiness_assessments (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  initiative_id uuid not null references initiatives(id) on delete cascade,
  department_id uuid references departments(id) on delete set null,
  assessed_on date not null default current_date,
  awareness smallint check (awareness between 1 and 5),
  desire smallint check (desire between 1 and 5),
  knowledge smallint check (knowledge between 1 and 5),
  ability smallint check (ability between 1 and 5),
  reinforcement smallint check (reinforcement between 1 and 5),
  adoption_pct smallint check (adoption_pct between 0 and 100),
  notes text,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_readiness_workspace on readiness_assessments(workspace_id);
create index if not exists idx_readiness_initiative on readiness_assessments(initiative_id);

alter table stakeholders add column if not exists influence smallint check (influence between 1 and 5);
alter table stakeholders add column if not exists impact_level smallint check (impact_level between 1 and 5);
alter table stakeholders add column if not exists support text check (support in ('supportive', 'neutral', 'resistant'));

create table if not exists stakeholder_engagements (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  stakeholder_id uuid not null references stakeholders(id) on delete cascade,
  engaged_on date not null default current_date,
  channel text,
  note text not null,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_engagements_workspace on stakeholder_engagements(workspace_id);
create index if not exists idx_engagements_stakeholder on stakeholder_engagements(stakeholder_id);

create table if not exists training_sessions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  initiative_id uuid not null references initiatives(id) on delete cascade,
  learning_need_id uuid references learning_needs(id) on delete set null,
  title text not null,
  session_date date,
  facilitator text,
  invited integer not null default 0 check (invited >= 0),
  attended integer not null default 0 check (attended >= 0),
  status text not null default 'planned' check (status in ('planned', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists idx_training_workspace on training_sessions(workspace_id);
create index if not exists idx_training_initiative on training_sessions(initiative_id);

create table if not exists raid_items (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  program_id uuid not null references programs(id) on delete cascade,
  initiative_id uuid references initiatives(id) on delete set null,
  kind text not null check (kind in ('risk', 'assumption', 'issue', 'decision')),
  title text not null,
  description text,
  owner_name text,
  likelihood text check (likelihood in ('low', 'medium', 'high')),
  severity text check (severity in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'closed')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_raid_workspace on raid_items(workspace_id);
create index if not exists idx_raid_program on raid_items(program_id);

create table if not exists benefit_measures (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  program_id uuid not null references programs(id) on delete cascade,
  name text not null,
  unit text,
  baseline numeric(14,2),
  target numeric(14,2),
  current_value numeric(14,2),
  measured_on date,
  owner_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_benefits_workspace on benefit_measures(workspace_id);
create index if not exists idx_benefits_program on benefit_measures(program_id);

create table if not exists share_links (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  program_id uuid not null references programs(id) on delete cascade,
  token text not null unique,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists idx_share_links_program on share_links(program_id);

alter table programs add column if not exists change_lead_name text;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'readiness_assessments', 'stakeholder_engagements', 'training_sessions',
    'raid_items', 'benefit_measures', 'share_links'
  ]
  loop
    execute format('alter table %I enable row level security', tbl);
    execute format('drop policy if exists %I on %I', 'owner_or_member_' || tbl, tbl);
    execute format($p$
      create policy %I on %I for all
      using (
        account_id = current_account_id()
        and (current_user_role() = 'owner' or workspace_id in (select current_workspace_ids()))
      )
      with check (
        account_id = current_account_id()
        and (current_user_role() = 'owner' or workspace_id in (select current_workspace_ids()))
      )$p$, 'owner_or_member_' || tbl, tbl);
  end loop;
end $$;
