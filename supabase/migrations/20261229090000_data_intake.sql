-- Data intake: clients send files they already have (exports, decks, notes),
-- an agent proposes records, and the change lead approves them.
-- Additive only. Nothing reaches live tables until a proposal is applied.

create table if not exists intake_batches (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  initiative_id uuid references initiatives(id) on delete set null,
  source text not null default 'file' check (source in ('file', 'notes', 'pulse', 'email')),
  title text not null,
  file_name text,
  storage_path text,
  content_type text,
  notes_text text,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'reading', 'review', 'applied', 'failed', 'undone')),
  error text,
  summary jsonb not null default '{}'::jsonb,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_intake_batches_workspace on intake_batches(workspace_id, created_at desc);

create table if not exists intake_proposals (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  batch_id uuid not null references intake_batches(id) on delete cascade,
  kind text not null check (kind in ('department', 'person', 'impact', 'stakeholder')),
  data jsonb not null default '{}'::jsonb,
  issues text[] not null default '{}',
  confidence numeric(3, 2),
  source_excerpt text,
  status text not null default 'pending'
    check (status in ('pending', 'rejected', 'applied', 'undone')),
  created_record_id uuid,
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_intake_proposals_batch on intake_proposals(batch_id);
create index if not exists idx_intake_proposals_workspace on intake_proposals(workspace_id);

-- Where each record came from, so a whole intake can be undone in one step.
alter table departments add column if not exists source_batch_id uuid references intake_batches(id) on delete set null;
alter table people add column if not exists source_batch_id uuid references intake_batches(id) on delete set null;
alter table impacts add column if not exists source_batch_id uuid references intake_batches(id) on delete set null;
alter table stakeholders add column if not exists source_batch_id uuid references intake_batches(id) on delete set null;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['intake_batches', 'intake_proposals']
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
