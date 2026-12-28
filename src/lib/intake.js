import { supabase } from './supabase';
import { parseDbError } from './constants';
import { uploadAttachment } from './attachments';

/** Data intake: files in, proposed records out, change lead approves. */

export const INTAKE_KINDS = [
  { kind: 'department', label: 'Teams' },
  { kind: 'person', label: 'People' },
  { kind: 'impact', label: 'Impacts' },
  { kind: 'stakeholder', label: 'Stakeholders' },
];

export const SURE_CONFIDENCE = 0.8;

const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9@.]+/g, ' ').trim();

function check(error) {
  if (error) throw new Error(parseDbError(error));
}

export async function listBatches(workspaceId) {
  const { data, error } = await supabase
    .from('intake_batches')
    .select('id, account_id, workspace_id, title, source, file_name, status, error, summary, org_id, initiative_id, created_at')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(50);
  check(error);
  return data || [];
}

export async function listProposals(batchId) {
  const { data, error } = await supabase
    .from('intake_proposals')
    .select('*')
    .eq('batch_id', batchId)
    .order('confidence', { ascending: true, nullsFirst: true });
  check(error);
  return data || [];
}

async function callRead(batchId) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch('/api/intake-extract', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify({ batchId }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'ChangeView could not read this file.');
  return body;
}

/** Create a batch, upload the file (or keep the notes), then ask the agent to read it. */
export async function startIntake({ accountId, workspaceId, orgId, initiativeId, title, file, notes, userId }) {
  const source = file ? 'file' : 'notes';
  const { data: batch, error } = await supabase
    .from('intake_batches')
    .insert({
      account_id: accountId,
      workspace_id: workspaceId,
      org_id: orgId,
      initiative_id: initiativeId || null,
      source,
      title: title || (file ? file.name : 'Workshop notes'),
      file_name: file ? file.name : null,
      content_type: file ? file.type || null : 'text/plain',
      notes_text: file ? null : notes,
      created_by: userId || null,
    })
    .select()
    .single();
  check(error);
  if (file) {
    const up = await uploadAttachment({ accountId, workspaceId, folder: `intake/${batch.id}`, file });
    const { error: upErr } = await supabase
      .from('intake_batches')
      .update({ storage_path: up.storagePath })
      .eq('id', batch.id);
    check(upErr);
  }
  await callRead(batch.id);
  return batch.id;
}

export async function retryIntake(batchId) {
  return callRead(batchId);
}

export async function saveProposalData(id, data) {
  const { error } = await supabase.from('intake_proposals').update({ data }).eq('id', id);
  check(error);
}

export async function rejectProposals(ids, userId) {
  if (!ids.length) return;
  const { error } = await supabase
    .from('intake_proposals')
    .update({ status: 'rejected', reviewed_by: userId || null, reviewed_at: new Date().toISOString() })
    .in('id', ids);
  check(error);
}

/**
 * Write the approved proposals into live tables, in dependency order:
 * teams, then people, then impacts, then stakeholders.
 * Each record carries source_batch_id so the whole intake can be undone.
 */
export async function applyProposals(batch, proposals, userId) {
  const now = new Date().toISOString();
  const stamp = { source_batch_id: batch.id };
  const base = { account_id: batch.account_id || undefined, workspace_id: batch.workspace_id };
  const results = { applied: 0, failed: [] };

  const { data: depts } = await supabase
    .from('departments').select('id, name').eq('workspace_id', batch.workspace_id).eq('org_id', batch.org_id);
  const deptByName = new Map((depts || []).map((d) => [norm(d.name), d.id]));
  const { data: people } = await supabase
    .from('people').select('id, name, email').eq('workspace_id', batch.workspace_id).eq('is_active', true);
  const personByEmail = new Map();
  const personByName = new Map();
  (people || []).forEach((p) => {
    if (p.email) personByEmail.set(norm(p.email), p.id);
    personByName.set(norm(p.name), [...(personByName.get(norm(p.name)) || []), p.id]);
  });

  const markApplied = async (p, recordId) => {
    const { error } = await supabase
      .from('intake_proposals')
      .update({ status: 'applied', created_record_id: recordId, reviewed_by: userId || null, reviewed_at: now })
      .eq('id', p.id);
    check(error);
    results.applied += 1;
  };

  const order = ['department', 'person', 'impact', 'stakeholder'];
  for (const kind of order) {
    for (const p of proposals.filter((x) => x.kind === kind)) {
      const d = p.data || {};
      try {
        if (kind === 'department') {
          const { data, error } = await supabase
            .from('departments')
            .insert({ ...base, ...stamp, org_id: batch.org_id, name: d.name, location: d.location || null })
            .select('id').single();
          check(error);
          deptByName.set(norm(d.name), data.id);
          await markApplied(p, data.id);
        } else if (kind === 'person') {
          const deptId = d.department_id || deptByName.get(norm(d.department_name)) || null;
          const { data, error } = await supabase
            .from('people')
            .insert({ ...base, ...stamp, name: d.name, email: d.email || null, title: d.title || null, department_id: deptId })
            .select('id').single();
          check(error);
          if (d.email) personByEmail.set(norm(d.email), data.id);
          personByName.set(norm(d.name), [...(personByName.get(norm(d.name)) || []), data.id]);
          await markApplied(p, data.id);
        } else if (kind === 'impact') {
          const deptId = d.department_id || deptByName.get(norm(d.department_name)) || null;
          if (!d.initiative_id) throw new Error('Pick an initiative first');
          if (!deptId) throw new Error(`Add the team "${d.department_name || ''}" first`);
          const { data, error } = await supabase
            .from('impacts')
            .insert({
              ...base,
              ...stamp,
              initiative_id: d.initiative_id,
              department_id: deptId,
              impact_description: d.description,
              headcount_impacted: d.headcount || 0,
              current_state_process: d.current_state || null,
              future_state_process: d.future_state || null,
              severity_people: d.severity_people || 'none',
              severity_process: d.severity_process || 'none',
              severity_system: d.severity_system || 'none',
            })
            .select('id').single();
          check(error);
          await markApplied(p, data.id);
        } else if (kind === 'stakeholder') {
          let personId = d.person_id;
          if (!personId && d.email) personId = personByEmail.get(norm(d.email));
          if (!personId) {
            const hits = personByName.get(norm(d.person_name)) || [];
            if (hits.length === 1) [personId] = hits;
          }
          if (!personId) throw new Error(`Add ${d.person_name} as a person first`);
          if (!d.initiative_id) throw new Error('Pick an initiative first');
          const { data, error } = await supabase
            .from('stakeholders')
            .insert({
              ...base,
              ...stamp,
              initiative_id: d.initiative_id,
              person_id: personId,
              project_role: d.role || null,
              influence: d.influence || null,
              impact_level: d.impact_level || null,
              support: d.support || null,
            })
            .select('id').single();
          check(error);
          await markApplied(p, data.id);
        }
      } catch (err) {
        results.failed.push({ id: p.id, message: err.message });
      }
    }
  }

  const { data: left } = await supabase
    .from('intake_proposals').select('id').eq('batch_id', batch.id).eq('status', 'pending');
  if (!(left || []).length) {
    await supabase.from('intake_batches').update({ status: 'applied', updated_at: now }).eq('id', batch.id);
  }
  return results;
}

/** Remove every record this intake added, newest dependants first. */
export async function undoBatch(batchId) {
  for (const table of ['stakeholders', 'impacts', 'people', 'departments']) {
    const { error } = await supabase.from(table).delete().eq('source_batch_id', batchId);
    if (error) {
      throw new Error(`Could not undo: some ${table} from this intake are now used elsewhere. ${parseDbError(error)}`);
    }
  }
  const now = new Date().toISOString();
  await supabase.from('intake_proposals').update({ status: 'undone' }).eq('batch_id', batchId).eq('status', 'applied');
  await supabase.from('intake_batches').update({ status: 'undone', updated_at: now }).eq('id', batchId);
}
