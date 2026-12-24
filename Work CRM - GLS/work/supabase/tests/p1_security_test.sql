-- ============================================================================
-- REPEATABLE P1 SECURITY VERIFICATION TEST
-- Run on a LOCAL or STAGING Supabase project AFTER applying:
--   20261223000001_work_schema.sql
--   20261224000001_p1_security_hardening.sql
-- Everything runs inside a single transaction and ENDS WITH ROLLBACK,
-- so it leaves zero test data behind.
-- ============================================================================

begin;

-- Fixture IDs
do $$
declare
  ws_a uuid := '00000000-0000-0000-0000-0000000000a1';
  ws_b uuid := '00000000-0000-0000-0000-0000000000b1';

  u_owner    uuid := '00000000-0000-0000-0000-000000000001';
  u_admin    uuid := '00000000-0000-0000-0000-000000000002';
  u_editor   uuid := '00000000-0000-0000-0000-000000000003';
  u_viewer   uuid := '00000000-0000-0000-0000-000000000004';
  u_outsider uuid := '00000000-0000-0000-0000-000000000005';
  u_dual     uuid := '00000000-0000-0000-0000-000000000006';

  ch_a uuid := '00000000-0000-0000-0000-0000000010a1';
  ch_b uuid := '00000000-0000-0000-0000-0000000010b1';
  ci_a uuid := '00000000-0000-0000-0000-0000000020a1';
  ci_b uuid := '00000000-0000-0000-0000-0000000020b1';
  t_a  uuid := '00000000-0000-0000-0000-0000000030a1';
  n_ws uuid := '00000000-0000-0000-0000-000000004001';
  n_adm uuid := '00000000-0000-0000-0000-000000004002';
  n_priv_owner uuid := '00000000-0000-0000-0000-000000004003';
  n_priv_editor uuid := '00000000-0000-0000-0000-000000004004';
  int_a uuid := '00000000-0000-0000-0000-0000000050a1';

  cnt int;
  caught boolean;
begin
  -- Seed auth.users (requires postgres / service_role running this script)
  insert into auth.users (id, email) values
    (u_owner, 'owner@test.local'),
    (u_admin, 'admin@test.local'),
    (u_editor, 'editor@test.local'),
    (u_viewer, 'viewer@test.local'),
    (u_outsider, 'outsider@test.local'),
    (u_dual, 'dual@test.local')
  on conflict (id) do nothing;

  insert into public.workspaces (id, name, slug, owner_id) values
    (ws_a, 'Workspace A', 'test-ws-a', u_owner),
    (ws_b, 'Workspace B', 'test-ws-b', u_owner)
  on conflict (id) do nothing;

  insert into public.workspace_members (workspace_id, user_id, role, status) values
    (ws_a, u_owner, 'owner', 'active'),
    (ws_a, u_admin, 'admin', 'active'),
    (ws_a, u_editor, 'editor', 'active'),
    (ws_a, u_viewer, 'viewer', 'active'),
    (ws_a, u_dual, 'editor', 'active'),
    (ws_b, u_owner, 'owner', 'active'),
    (ws_b, u_dual, 'editor', 'active')
  on conflict (workspace_id, user_id) do nothing;

  insert into public.channels (id, workspace_id, name, platform) values
    (ch_a, ws_a, 'Channel A', 'YouTube'),
    (ch_b, ws_b, 'Channel B', 'YouTube');

  insert into public.content_items (id, workspace_id, primary_channel_id, title, created_by) values
    (ci_a, ws_a, ch_a, 'Content A', u_owner),
    (ci_b, ws_b, ch_b, 'Content B', u_owner);

  insert into public.tasks (id, workspace_id, title, created_by) values
    (t_a, ws_a, 'Task A', u_owner);

  insert into public.notes (id, workspace_id, title, visibility, created_by) values
    (n_ws, ws_a, 'Workspace Note', 'Workspace', u_owner),
    (n_adm, ws_a, 'Admin Only Note', 'Admins', u_owner),
    (n_priv_owner, ws_a, 'Owner Private Note', 'Private', u_owner),
    (n_priv_editor, ws_a, 'Editor Private Note', 'Private', u_editor);

  insert into public.comments (workspace_id, entity_type, entity_id, user_id, body) values
    (ws_a, 'note', n_adm, u_owner, 'Secret admin comment'),
    (ws_a, 'note', n_priv_owner, u_owner, 'Owner private comment');

  insert into public.note_links (workspace_id, note_id, entity_type, entity_id) values
    (ws_a, n_adm, 'task', t_a),
    (ws_a, n_priv_owner, 'task', t_a);

  insert into public.integrations (id, workspace_id, provider, external_account_id) values
    (int_a, ws_a, 'youtube', 'acct-a');

  -- ------------------------------------------------------------------
  -- TEST 1: ANON reads 0 rows
  -- ------------------------------------------------------------------
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  select count(*) into cnt from public.tasks;
  assert cnt = 0, format('ANON should read 0 tasks, got %s', cnt);
  select count(*) into cnt from public.notes;
  assert cnt = 0, format('ANON should read 0 notes, got %s', cnt);

  -- ------------------------------------------------------------------
  -- TEST 2: OUTSIDER reads 0 rows
  -- ------------------------------------------------------------------
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', u_outsider, 'role', 'authenticated')::text, true);
  select count(*) into cnt from public.tasks;
  assert cnt = 0, format('OUTSIDER should read 0 tasks, got %s', cnt);
  select count(*) into cnt from public.content_items;
  assert cnt = 0, format('OUTSIDER should read 0 content_items, got %s', cnt);

  -- ------------------------------------------------------------------
  -- TEST 3: VIEWER can SELECT, INSERT fails, UPDATE/DELETE affect 0 rows
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', u_viewer, 'role', 'authenticated')::text, true);
  select count(*) into cnt from public.tasks where id = t_a;
  assert cnt = 1, 'VIEWER should SELECT task A';

  caught := false;
  begin
    insert into public.tasks (workspace_id, title) values (ws_a, 'Viewer task');
  exception when insufficient_privilege then
    caught := true;
  end;
  assert caught, 'VIEWER INSERT into tasks must fail';

  update public.tasks set title = 'Hacked' where id = t_a;
  get diagnostics cnt = row_count;
  assert cnt = 0, format('VIEWER UPDATE must affect 0 rows, got %s', cnt);

  delete from public.tasks where id = t_a;
  get diagnostics cnt = row_count;
  assert cnt = 0, format('VIEWER DELETE must affect 0 rows, got %s', cnt);

  -- Viewer cannot read Admins note or others' Private notes
  select count(*) into cnt from public.notes where id in (n_adm, n_priv_owner, n_priv_editor);
  assert cnt = 0, format('VIEWER should not read Admins/Private notes, got %s', cnt);

  -- ------------------------------------------------------------------
  -- TEST 4: EDITOR normal ops work; cannot write integrations; note visibility
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', u_editor, 'role', 'authenticated')::text, true);
  insert into public.tasks (workspace_id, title, created_by) values (ws_a, 'Editor task', u_editor);
  update public.tasks set title = 'Task A edited' where id = t_a;
  get diagnostics cnt = row_count;
  assert cnt = 1, 'EDITOR should update task A';

  -- Editor cannot INSERT or DELETE channels
  caught := false;
  begin
    insert into public.channels (workspace_id, name, platform)
    values (ws_a, 'Editor Channel', 'YouTube');
  exception when insufficient_privilege then
    caught := true;
  end;
  assert caught, 'EDITOR INSERT into channels must fail';

  delete from public.channels where id = ch_a;
  get diagnostics cnt = row_count;
  assert cnt = 0, format('EDITOR DELETE on channels must affect 0 rows, got %s', cnt);

  -- Editor cannot INSERT into integrations
  caught := false;
  begin
    insert into public.integrations (workspace_id, provider, external_account_id)
    values (ws_a, 'ga4', 'acct-editor');
  exception when insufficient_privilege then
    caught := true;
  end;
  assert caught, 'EDITOR INSERT into integrations must fail';

  -- Editor cannot read Admins note or Owner Private note, CAN read Workspace + own Private
  select count(*) into cnt from public.notes where id in (n_adm, n_priv_owner);
  assert cnt = 0, format('EDITOR should not read Admins/Owner Private notes, got %s', cnt);
  select count(*) into cnt from public.notes where id in (n_ws, n_priv_editor);
  assert cnt = 2, format('EDITOR should read Workspace + own Private note, got %s', cnt);

  -- Editor cannot read comments or note_links on Admins/Owner Private notes
  select count(*) into cnt from public.comments where entity_type = 'note' and entity_id in (n_adm, n_priv_owner);
  assert cnt = 0, format('EDITOR should not read comments on hidden notes, got %s', cnt);
  select count(*) into cnt from public.note_links where note_id in (n_adm, n_priv_owner);
  assert cnt = 0, format('EDITOR should not read note_links on hidden notes, got %s', cnt);

  -- Editor cannot change notes.created_by
  caught := false;
  begin
    update public.notes set created_by = u_editor where id = n_ws;
  exception when others then
    caught := true;
  end;
  assert caught, 'EDITOR must not be able to change notes.created_by';

  -- ------------------------------------------------------------------
  -- TEST 5: DUAL-WORKSPACE MEMBER cannot link child in A to parent in B
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', u_dual, 'role', 'authenticated')::text, true);
  caught := false;
  begin
    insert into public.content_items (workspace_id, primary_channel_id, title)
    values (ws_a, ch_b, 'Cross-WS Content');
  exception when foreign_key_violation then
    caught := true;
  end;
  assert caught, 'Cross-workspace composite FK (content_items -> channels) must fail';

  caught := false;
  begin
    insert into public.content_items (workspace_id, parent_content_id, title)
    values (ws_a, ci_b, 'Cross-WS Derivative');
  exception when foreign_key_violation then
    caught := true;
  end;
  assert caught, 'Cross-workspace composite FK (parent_content_id) must fail';

  caught := false;
  begin
    insert into public.task_links (workspace_id, task_id, entity_type, entity_id)
    values (ws_a, t_a, 'content', ci_b);
  exception when others then
    caught := true;
  end;
  assert caught, 'Cross-workspace polymorphic task_links must fail';

  caught := false;
  begin
    insert into public.comments (workspace_id, entity_type, entity_id, user_id, body)
    values (ws_a, 'unknown_type', ci_a, u_dual, 'Bad type');
  exception when others then
    caught := true;
  end;
  assert caught, 'Unknown entity_type on comments must fail';

  -- ------------------------------------------------------------------
  -- TEST 6: OWNER / ADMIN can read Admins notes and write channels/integrations
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  select count(*) into cnt from public.notes where id = n_adm;
  assert cnt = 1, 'ADMIN should read Admins note';
  insert into public.channels (workspace_id, name, platform)
  values (ws_a, 'Admin Channel', 'YouTube');
  insert into public.integrations (workspace_id, provider, external_account_id)
  values (ws_a, 'gsc', 'acct-admin');

  raise notice 'ALL P1 SECURITY TESTS PASSED';
end $$;

rollback;
