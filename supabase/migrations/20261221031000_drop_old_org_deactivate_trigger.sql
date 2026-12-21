-- Live database had an older hand-made copy of the org cascade
-- (trigger_cascade_org_deactivate) but no organizations.is_active column,
-- so Add Org failed with "Could not find the 'is_active' column".
-- 020_organizations_is_active.sql was applied live on 21 Dec 2026; this removes
-- the duplicate so only trigger_cascade_organization_deactivate runs.
drop trigger if exists trigger_cascade_org_deactivate on organizations;
drop function if exists cascade_org_deactivate();

notify pgrst, 'reload schema';
