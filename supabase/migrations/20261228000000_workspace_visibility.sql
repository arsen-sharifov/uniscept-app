alter table public.workspaces
  add column visibility text not null default 'open',
  add constraint workspaces_visibility_check check (visibility in ('open', 'restricted'));

create table public.visibility_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  role_id uuid unique references public.workspace_roles(id) on delete cascade,
  user_id uuid,
  mode text not null,
  unique (workspace_id, user_id),
  foreign key (workspace_id, user_id) references public.workspace_members(workspace_id, user_id) on delete cascade,
  constraint visibility_rules_mode_check check (mode in ('except', 'only')),
  constraint visibility_rules_subject_check check (num_nonnulls(role_id, user_id) = 1)
);

create table public.visibility_rule_items (
  rule_id uuid not null references public.visibility_rules(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete cascade deferrable initially deferred,
  thread_id uuid references public.threads(id) on delete cascade deferrable initially deferred,
  item_id uuid not null generated always as (coalesce(folder_id, thread_id)) stored,
  primary key (rule_id, item_id),
  constraint visibility_rule_items_target_check check (num_nonnulls(folder_id, thread_id) = 1)
);

create index visibility_rule_items_folder_id_idx
  on public.visibility_rule_items(folder_id) where folder_id is not null;
create index visibility_rule_items_thread_id_idx
  on public.visibility_rule_items(thread_id) where thread_id is not null;

alter table public.visibility_rules enable row level security;
alter table public.visibility_rule_items enable row level security;

revoke all on public.visibility_rules, public.visibility_rule_items from anon, authenticated;
grant select, insert, update, delete on public.visibility_rules, public.visibility_rule_items to service_role;

grant update (visibility) on public.workspaces to authenticated;
revoke insert (id) on public.folders, public.threads from authenticated;

create or replace function public.active_visibility_rule(p_workspace_id uuid, p_user_id uuid)
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select v.id
  from public.workspace_members m
  join public.workspace_roles r on r.id = m.role_id and not r.can_manage_workspace
  join public.workspaces w on w.id = m.workspace_id and w.visibility = 'restricted'
  join public.visibility_rules v
    on v.workspace_id = m.workspace_id and (v.user_id = m.user_id or v.role_id = m.role_id)
  where m.workspace_id = p_workspace_id
    and m.user_id = p_user_id
  order by v.role_id nulls first
  limit 1;
$$;

create or replace function public.is_shown_by_rule(p_rule_id uuid, p_item_id uuid, p_folder_id uuid)
returns boolean
language sql
security definer
volatile
set search_path = public
as $$
  select p_rule_id is null or exists (
    select 1
    from public.visibility_rules v
    where v.id = p_rule_id
      and (v.mode = 'only') = exists (
        select 1
        from public.visibility_rule_items i
        where i.rule_id = v.id
          and i.item_id in (
            p_item_id,
            p_folder_id,
            (select f.parent_folder_id from public.folders f where f.id = p_folder_id)
          )
      )
  );
$$;

create or replace function public.can_see_item(p_workspace_id uuid, p_item_id uuid, p_folder_id uuid)
returns boolean
language plpgsql
security definer
volatile
set search_path = public
as $$
declare
  is_limited boolean;
begin
  select w.visibility = 'restricted' and not r.can_manage_workspace into is_limited
  from public.workspace_members m
  join public.workspace_roles r on r.id = m.role_id
  join public.workspaces w on w.id = m.workspace_id
  where m.workspace_id = p_workspace_id
    and m.user_id = auth.uid();

  if is_limited then
    return public.is_shown_by_rule(
      public.active_visibility_rule(p_workspace_id, auth.uid()), p_item_id, p_folder_id
    );
  end if;

  return found;
end;
$$;

create or replace function public.can_move_between(p_workspace_id uuid, p_from_folder_id uuid, p_to_folder_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select auth.uid() is null
    or (
      (p_from_folder_id is null or public.can_see_item(p_workspace_id, null, p_from_folder_id))
      and (p_to_folder_id is null or public.can_see_item(p_workspace_id, null, p_to_folder_id))
    );
$$;

create or replace function public.choose_root_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.can_see_item(new.workspace_id, new.id, null) then
    return new;
  end if;

  insert into public.visibility_rule_items (rule_id, folder_id, thread_id)
  select v.id,
    case tg_table_name when 'folders' then new.id end,
    case tg_table_name when 'threads' then new.id end
  from public.visibility_rules v
  where v.id = public.active_visibility_rule(new.workspace_id, auth.uid())
    and v.mode = 'only'
  on conflict do nothing;

  return new;
end;
$$;

create or replace function public.drop_covered_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.visibility_rule_items i
  using public.visibility_rules v
  where v.id = public.active_visibility_rule(new.workspace_id, auth.uid())
    and v.mode = 'only'
    and i.rule_id = v.id
    and i.item_id = new.id;

  return null;
end;
$$;

create trigger on_root_folder_placing
  before insert or update of parent_folder_id on public.folders
  for each row
  when (new.parent_folder_id is null)
  execute function public.choose_root_item();

create trigger on_root_thread_placing
  before insert or update of folder_id on public.threads
  for each row
  when (new.folder_id is null)
  execute function public.choose_root_item();

create trigger on_folder_nested
  after update of parent_folder_id on public.folders
  for each row
  when (new.parent_folder_id is not null and new.parent_folder_id is distinct from old.parent_folder_id)
  execute function public.drop_covered_item();

create trigger on_thread_nested
  after update of folder_id on public.threads
  for each row
  when (new.folder_id is not null and new.folder_id is distinct from old.folder_id)
  execute function public.drop_covered_item();

alter policy "members read folders" on public.folders
  using (public.can_see_item(workspace_id, id, parent_folder_id));

alter policy "structure managers write folders" on public.folders
  using (
    public.has_workspace_permission(workspace_id, 'manage_structure')
    and public.can_see_item(workspace_id, id, parent_folder_id)
  )
  with check (
    public.has_workspace_permission(workspace_id, 'manage_structure')
    and public.can_see_item(workspace_id, id, parent_folder_id)
  );

alter policy "members read threads" on public.threads
  using (public.can_see_item(workspace_id, id, folder_id));

alter policy "structure managers write threads" on public.threads
  using (
    public.has_workspace_permission(workspace_id, 'manage_structure')
    and public.can_see_item(workspace_id, id, folder_id)
  )
  with check (
    public.has_workspace_permission(workspace_id, 'manage_structure')
    and public.can_see_item(workspace_id, id, folder_id)
  );

alter policy "editors insert canvas nodes" on public.canvas_nodes
  with check (
    (
      public.has_workspace_permission(
        (select t.workspace_id from public.threads t where t.id = canvas_nodes.thread_id),
        'edit_canvas'
      )
      or (
        canvas_nodes.type = 'question-node'
        and public.has_workspace_permission(
          (select t.workspace_id from public.threads t where t.id = canvas_nodes.thread_id),
          'manage_structure'
        )
      )
    )
    and (
      created_by = auth.uid()
      or public.is_restored_canvas_node(canvas_nodes.id, canvas_nodes.created_by)
    )
    and (
      canvas_nodes.type <> 'question-node'
      or not public.thread_has_question_node(canvas_nodes.thread_id)
    )
    and (
      canvas_nodes.source_node_id is null
      or public.can_reference_canvas_node(canvas_nodes.source_node_id, canvas_nodes.thread_id)
      or public.is_restored_canvas_node(canvas_nodes.id, canvas_nodes.created_by)
    )
  );

create or replace function public.can_reference_canvas_node(source_id uuid, target_thread_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.canvas_nodes source_n
    join public.threads source_t on source_t.id = source_n.thread_id
    join public.threads target_t on target_t.id = target_thread_id
    where source_n.id = source_id
      and source_n.type = 'canvas-node'
      and source_t.workspace_id = target_t.workspace_id
      and public.can_see_item(source_t.workspace_id, source_t.id, source_t.folder_id)
      and public.can_see_item(target_t.workspace_id, target_t.id, target_t.folder_id)
  );
$$;

create function public.get_reference_quotes(p_thread_id uuid)
returns table (
  source_node_id uuid,
  label text,
  rich_label jsonb
)
language sql
security definer
stable
set search_path = public
as $$
  select source_n.id, source_n.label, source_n.rich_label
  from public.canvas_nodes source_n
  where source_n.id in (
    select reference_n.source_node_id
    from public.threads t
    join public.canvas_nodes reference_n on reference_n.thread_id = t.id
    where t.id = p_thread_id
      and public.can_see_item(t.workspace_id, t.id, t.folder_id)
  );
$$;

create or replace function public.thread_has_question_node(p_thread_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.canvas_nodes q
    join public.threads t on t.id = q.thread_id
    where q.thread_id = p_thread_id
      and q.type = 'question-node'
      and public.can_see_item(t.workspace_id, t.id, t.folder_id)
  );
$$;

create or replace function public.update_canvas_node_positions(updates jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  rows_updated integer;
begin
  update public.canvas_nodes c
     set position_x = (u->>'position_x')::float8,
         position_y = (u->>'position_y')::float8
    from jsonb_array_elements(updates) as u, public.threads t
   where c.id = (u->>'id')::uuid
     and t.id = c.thread_id
     and public.has_workspace_permission(t.workspace_id, 'edit_canvas')
     and public.can_see_item(t.workspace_id, t.id, t.folder_id);
  get diagnostics rows_updated = row_count;
  return rows_updated;
end;
$$;

create or replace function public.can_edit_node_canvas(p_node_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.canvas_nodes n
    join public.threads t on t.id = n.thread_id
    where n.id = p_node_id
      and public.has_workspace_permission(t.workspace_id, 'edit_canvas')
      and public.can_see_item(t.workspace_id, t.id, t.folder_id)
  );
$$;

create or replace function public.set_canvas_node_status(p_node_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.canvas_node_workspace_id(p_node_id) is null then
    return;
  end if;

  if not public.can_edit_node_canvas(p_node_id) then
    raise exception 'You cannot edit this canvas' using errcode = '42501';
  end if;

  if p_status is not null and p_status not in ('valid', 'invalid') then
    raise exception 'Invalid status' using errcode = '22023';
  end if;

  update public.canvas_nodes set status = p_status where id = p_node_id;
end;
$$;

create or replace function public.set_canvas_node_answer(p_node_id uuid, p_is_answer boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.canvas_node_workspace_id(p_node_id) is null then
    return;
  end if;

  if not public.can_edit_node_canvas(p_node_id) then
    raise exception 'You cannot edit this canvas' using errcode = '42501';
  end if;

  update public.canvas_nodes set is_answer = p_is_answer where id = p_node_id;
end;
$$;

create or replace function public.can_restore_node_comment_text(kept public.deleted_node_comments)
returns boolean
language sql
stable
set search_path = public
as $$
  select kept.author_id is not distinct from auth.uid()
    and kept.comment_deleted_at is null
    and exists (
      select 1
      from public.threads t
      where t.id = kept.thread_id
        and public.has_workspace_permission(t.workspace_id, 'comment')
        and public.can_see_item(t.workspace_id, t.id, t.folder_id)
    );
$$;

create or replace function public.guard_folder_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  creates_cycle boolean;
  parent_depth integer;
  subtree_height integer;
begin
  if tg_op = 'UPDATE'
    and new.parent_folder_id is not distinct from old.parent_folder_id
    and new.workspace_id = old.workspace_id then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and not public.can_move_between(new.workspace_id, old.parent_folder_id, new.parent_folder_id) then
    raise exception 'A folder can only be moved between places you can see' using errcode = '42501';
  end if;

  if new.parent_folder_id is null then
    return new;
  end if;

  if auth.uid() is not null and not public.has_workspace_permission(new.workspace_id, 'manage_structure') then
    return new;
  end if;

  if new.parent_folder_id = new.id then
    raise exception 'A folder cannot be moved into itself' using errcode = '22023';
  end if;

  perform 1 from public.folders
  where id = new.parent_folder_id and workspace_id = new.workspace_id
  for share;
  if not found then
    raise exception 'A folder can only be nested inside its own workspace' using errcode = '22023';
  end if;

  with recursive chain(id, parent_folder_id) as (
    select f.id, f.parent_folder_id from public.folders f where f.id = new.parent_folder_id
    union
    select f.id, f.parent_folder_id from public.folders f join chain c on f.id = c.parent_folder_id
  )
  select coalesce(bool_or(chain.id = new.id), false), count(*)::integer - 1
    into creates_cycle, parent_depth
  from chain;

  if creates_cycle then
    raise exception 'A folder cannot be moved into its own subfolder' using errcode = '22023';
  end if;

  with recursive below(id, level) as (
    select f.id, 1 from public.folders f where f.parent_folder_id = new.id
    union all
    select f.id, b.level + 1 from public.folders f join below b on f.parent_folder_id = b.id where b.level < 64
  )
  select coalesce(max(level), 0) into subtree_height from below;

  if parent_depth + 1 + subtree_height > 1 then
    raise exception 'Folders can only be nested one level deep' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function public.guard_thread_folder()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
    and new.folder_id is not distinct from old.folder_id
    and new.workspace_id = old.workspace_id then
    return new;
  end if;

  if tg_op = 'UPDATE' and not public.can_move_between(new.workspace_id, old.folder_id, new.folder_id) then
    raise exception 'A thread can only be moved between places you can see' using errcode = '42501';
  end if;

  if new.folder_id is null then
    return new;
  end if;

  if auth.uid() is not null and not public.has_workspace_permission(new.workspace_id, 'manage_structure') then
    return new;
  end if;

  if not exists (
    select 1 from public.folders where id = new.folder_id and workspace_id = new.workspace_id
  ) then
    raise exception 'A thread can only be placed in a folder of its own workspace' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function public.guard_folder_deletion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or pg_trigger_depth() > 1 then
    return old;
  end if;

  if exists (
      select 1
      from public.folders f
      where f.parent_folder_id = old.id
        and not public.can_see_item(f.workspace_id, f.id, f.parent_folder_id)
    )
    or exists (
      select 1
      from public.threads t
      join public.folders f on f.id = t.folder_id
      where old.id in (f.id, f.parent_folder_id)
        and not public.can_see_item(t.workspace_id, t.id, t.folder_id)
    ) then
    raise exception 'This folder holds something you cannot see' using errcode = '23001';
  end if;

  return old;
end;
$$;

create trigger on_folder_deleting
  before delete on public.folders
  for each row
  execute function public.guard_folder_deletion();

create function public.place_items(
  p_workspace_id uuid,
  p_parent_folder_id uuid,
  p_moved_ids uuid[],
  p_item_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ordered_ids uuid[];
begin
  if not public.has_workspace_permission(p_workspace_id, 'manage_structure')
    or not (p_parent_folder_id is null or public.can_see_item(p_workspace_id, null, p_parent_folder_id)) then
    raise exception 'You cannot place items here' using errcode = '42501';
  end if;

  perform 1 from public.workspaces where id = p_workspace_id for no key update;

  if exists (
    select 1
    from unnest(p_moved_ids) as moved(id)
    where not exists (
        select 1 from public.folders f
        where f.id = moved.id
          and f.workspace_id = p_workspace_id
          and public.can_see_item(f.workspace_id, f.id, f.parent_folder_id)
      )
      and not exists (
        select 1 from public.threads t
        where t.id = moved.id
          and t.workspace_id = p_workspace_id
          and public.can_see_item(t.workspace_id, t.id, t.folder_id)
      )
  ) then
    raise exception 'Item not found' using errcode = 'P0002';
  end if;

  with siblings as (
    select item.id, row_number() over (order by item.position, item.is_thread, item.created_at, item.id) as place
    from (
      select f.id, f.position, false as is_thread, f.created_at
      from public.folders f
      where f.workspace_id = p_workspace_id and f.parent_folder_id is not distinct from p_parent_folder_id
      union all
      select t.id, t.position, true, t.created_at
      from public.threads t
      where t.workspace_id = p_workspace_id and t.folder_id is not distinct from p_parent_folder_id
    ) item
  ),
  given as (
    select item.id, min(item.turn) as turn, min(s.place) as place
    from unnest(p_item_ids) with ordinality as item(id, turn)
    left join siblings s on s.id = item.id
    where item.id = any(p_moved_ids)
      or (s.id is not null and public.can_see_item(p_workspace_id, s.id, p_parent_folder_id))
    group by item.id
  ),
  open_places as (
    select g.place, row_number() over (order by g.place) as number
    from given g
    where g.place is not null
  ),
  numbered as (
    select g.id, g.turn, count(g.place) over (order by g.turn) as place_number
    from given g
  ),
  placed as (
    select s.id, s.place, 0 as turn
    from siblings s
    where not exists (select 1 from given g where g.id = s.id)
    union all
    select n.id, coalesce(o.place, 0), n.turn
    from numbered n
    left join open_places o on o.number = n.place_number
  )
  select array_agg(p.id order by p.place, p.turn) into ordered_ids from placed p;

  update public.folders
  set parent_folder_id = p_parent_folder_id
  where id = any(ordered_ids) and parent_folder_id is distinct from p_parent_folder_id;

  update public.threads
  set folder_id = p_parent_folder_id
  where id = any(ordered_ids) and folder_id is distinct from p_parent_folder_id;

  update public.folders f
  set position = item.place - 1
  from unnest(ordered_ids) with ordinality as item(id, place)
  where f.id = item.id and f.position <> item.place - 1;

  update public.threads t
  set position = item.place - 1
  from unnest(ordered_ids) with ordinality as item(id, place)
  where t.id = item.id and t.position <> item.place - 1;
end;
$$;

create function public.get_next_item_position(p_workspace_id uuid, p_parent_folder_id uuid)
returns integer
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(max(item.position), -1) + 1
  from (
    select f.position
    from public.folders f
    where f.workspace_id = p_workspace_id and f.parent_folder_id is not distinct from p_parent_folder_id
    union all
    select t.position
    from public.threads t
    where t.workspace_id = p_workspace_id and t.folder_id is not distinct from p_parent_folder_id
  ) item
  where public.has_workspace_permission(p_workspace_id, 'manage_structure')
    and (p_parent_folder_id is null or public.can_see_item(p_workspace_id, null, p_parent_folder_id));
$$;

create or replace function public.clear_reference_text()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.label = '';
  new.rich_label = null;

  return new;
end;
$$;

create trigger on_canvas_reference_storing
  before insert or update of label, rich_label on public.canvas_nodes
  for each row
  when (new.type = 'reference-node')
  execute function public.clear_reference_text();

alter table public.canvas_nodes disable trigger on_canvas_node_text_edited;

update public.canvas_nodes
set label = '', rich_label = null
where type = 'reference-node'
  and (label <> '' or rich_label is not null);

alter table public.canvas_nodes enable trigger on_canvas_node_text_edited;

update public.deleted_canvas_nodes
set label = '', rich_label = null
where type = 'reference-node'
  and (label <> '' or rich_label is not null);

create or replace function public.create_workspace_role(
  p_workspace_id uuid,
  p_name text,
  p_icon text,
  p_can_edit_canvas boolean,
  p_can_comment boolean,
  p_can_manage_structure boolean,
  p_can_manage_members boolean,
  p_can_manage_roles boolean,
  p_can_manage_workspace boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  next_position integer;
begin
  if not public.has_workspace_permission(p_workspace_id, 'manage_roles') then
    raise exception 'You cannot manage roles in this workspace' using errcode = '42501';
  end if;

  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Role name is required' using errcode = '22023';
  end if;

  if length(trim(p_name)) > 60 then
    raise exception 'Role name is too long' using errcode = '22023';
  end if;

  if not public.can_grant_permissions(
    p_workspace_id, p_can_edit_canvas, p_can_comment, p_can_manage_structure,
    p_can_manage_members, p_can_manage_roles, p_can_manage_workspace
  ) then
    raise exception 'You cannot grant permissions you do not have' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.workspace_roles
    where workspace_id = p_workspace_id and name = trim(p_name)
  ) then
    raise exception 'A role with this name already exists' using errcode = '23505';
  end if;

  select coalesce(max(position), 0) + 1 into next_position
  from public.workspace_roles where workspace_id = p_workspace_id;

  insert into public.workspace_roles (
    workspace_id, key, name, icon, is_system, is_owner,
    can_edit_canvas, can_comment, can_manage_structure, can_manage_members, can_manage_roles, can_manage_workspace, position
  )
  values (
    p_workspace_id, null, trim(p_name), p_icon, false, false,
    p_can_edit_canvas, p_can_comment, p_can_manage_structure, p_can_manage_members, p_can_manage_roles, p_can_manage_workspace, next_position
  )
  returning id into new_id;

  with member_rule as (
    select v.id, v.mode
    from public.visibility_rules v
    join public.workspace_roles r on r.id = v.role_id
    where r.workspace_id = p_workspace_id and r.key = 'member'
  ),
  new_rule as (
    insert into public.visibility_rules (workspace_id, role_id, mode)
    select p_workspace_id, new_id, member_rule.mode from member_rule
    returning id
  )
  insert into public.visibility_rule_items (rule_id, folder_id, thread_id)
  select new_rule.id, i.folder_id, i.thread_id
  from new_rule
  cross join member_rule
  join public.visibility_rule_items i on i.rule_id = member_rule.id;

  return new_id;
end;
$$;

create or replace function public.replace_visibility_rule_items(
  p_rule_id uuid,
  p_base public.visibility_rules,
  p_previous_item_ids uuid[],
  p_item_ids uuid[]
)
returns uuid[]
language plpgsql
set search_path = public
as $$
declare
  next_item_ids uuid[] := p_item_ids;
  is_first_own_rule boolean := p_base.id <> p_rule_id;
begin
  if p_previous_item_ids is not null
    and p_base.mode = (select v.mode from public.visibility_rules v where v.id = p_rule_id) then
    next_item_ids := array(
      select i.item_id
      from public.visibility_rule_items i
      where i.rule_id = p_base.id
        and (i.item_id <> all(p_previous_item_ids) or i.item_id = any(p_item_ids))
      union
      select added.id
      from unnest(p_item_ids) as added(id)
      where is_first_own_rule or added.id <> all(p_previous_item_ids)
    );
  end if;

  delete from public.visibility_rule_items
  where rule_id = p_rule_id and item_id <> all(next_item_ids);

  insert into public.visibility_rule_items (rule_id, folder_id)
  select v.id, f.id
  from public.visibility_rules v
  join public.folders f on f.workspace_id = v.workspace_id
  where v.id = p_rule_id and f.id = any(next_item_ids)
  on conflict do nothing;

  insert into public.visibility_rule_items (rule_id, thread_id)
  select v.id, t.id
  from public.visibility_rules v
  join public.threads t on t.workspace_id = v.workspace_id
  where v.id = p_rule_id and t.id = any(next_item_ids)
  on conflict do nothing;

  return array(select i.item_id from public.visibility_rule_items i where i.rule_id = p_rule_id);
end;
$$;

create or replace function public.get_visibility_rules(p_workspace_id uuid)
returns table (
  role_id uuid,
  user_id uuid,
  mode text,
  item_ids uuid[]
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if not public.has_workspace_permission(p_workspace_id, 'manage_workspace') then
    raise exception 'You cannot manage this workspace' using errcode = '42501';
  end if;

  return query
    select v.role_id, v.user_id, v.mode,
      array(select i.item_id from public.visibility_rule_items i where i.rule_id = v.id)
    from public.visibility_rules v
    where v.workspace_id = p_workspace_id;
end;
$$;

create or replace function public.set_role_visibility(
  p_role_id uuid,
  p_mode text,
  p_previous_item_ids uuid[],
  p_item_ids uuid[]
)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.workspace_roles;
  base_rule public.visibility_rules;
  saved_rule_id uuid;
begin
  select * into target from public.workspace_roles
  where id = p_role_id and public.is_workspace_member(workspace_id)
  for no key update;
  if not found then
    raise exception 'Role not found' using errcode = 'P0002';
  end if;

  if not public.has_workspace_permission(target.workspace_id, 'manage_workspace') then
    raise exception 'You cannot manage this workspace' using errcode = '42501';
  end if;

  if target.can_manage_workspace then
    raise exception 'A role that manages the workspace always sees everything' using errcode = '22023';
  end if;

  select * into base_rule from public.visibility_rules where role_id = p_role_id for update;

  delete from public.visibility_rules where role_id = p_role_id and mode <> p_mode;

  insert into public.visibility_rules (workspace_id, role_id, mode)
  values (target.workspace_id, p_role_id, p_mode)
  on conflict (role_id) do update set mode = excluded.mode
  returning id into saved_rule_id;

  return public.replace_visibility_rule_items(saved_rule_id, base_rule, p_previous_item_ids, p_item_ids);
end;
$$;

create or replace function public.set_member_visibility(
  p_workspace_id uuid,
  p_user_id uuid,
  p_mode text,
  p_previous_item_ids uuid[],
  p_item_ids uuid[]
)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  member_role public.workspace_roles;
  base_rule public.visibility_rules;
  saved_rule_id uuid;
begin
  if not public.has_workspace_permission(p_workspace_id, 'manage_workspace') then
    raise exception 'You cannot manage this workspace' using errcode = '42501';
  end if;

  select r.* into member_role
  from public.workspace_members m
  join public.workspace_roles r on r.id = m.role_id
  where m.workspace_id = p_workspace_id and m.user_id = p_user_id
  for no key update of m;
  if not found then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;

  if member_role.can_manage_workspace then
    raise exception 'A person who manages the workspace always sees everything' using errcode = '22023';
  end if;

  select * into base_rule
  from public.visibility_rules v
  where v.role_id = member_role.id
    or (v.workspace_id = p_workspace_id and v.user_id = p_user_id)
  order by v.role_id nulls first
  limit 1
  for update;

  delete from public.visibility_rules
  where workspace_id = p_workspace_id and user_id = p_user_id and mode <> p_mode;

  insert into public.visibility_rules (workspace_id, user_id, mode)
  values (p_workspace_id, p_user_id, p_mode)
  on conflict (workspace_id, user_id) do update set mode = excluded.mode
  returning id into saved_rule_id;

  return public.replace_visibility_rule_items(saved_rule_id, base_rule, p_previous_item_ids, p_item_ids);
end;
$$;

create or replace function public.reset_member_visibility(p_workspace_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_workspace_permission(p_workspace_id, 'manage_workspace') then
    raise exception 'You cannot manage this workspace' using errcode = '42501';
  end if;

  delete from public.visibility_rules where workspace_id = p_workspace_id and user_id = p_user_id;
end;
$$;

revoke execute on function public.active_visibility_rule(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.is_shown_by_rule(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.can_edit_node_canvas(uuid) from public, anon, authenticated;
revoke execute on function public.can_move_between(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.replace_visibility_rule_items(uuid, public.visibility_rules, uuid[], uuid[])
  from public, anon, authenticated;

revoke execute on function public.can_see_item(uuid, uuid, uuid) from public;
grant execute on function public.can_see_item(uuid, uuid, uuid) to anon, authenticated, service_role;

revoke execute on function public.place_items(uuid, uuid, uuid[], uuid[]) from public, anon;
revoke execute on function public.get_next_item_position(uuid, uuid) from public, anon;
revoke execute on function public.get_reference_quotes(uuid) from public, anon;
revoke execute on function public.get_visibility_rules(uuid) from public, anon;
revoke execute on function public.set_role_visibility(uuid, text, uuid[], uuid[]) from public, anon;
revoke execute on function public.set_member_visibility(uuid, uuid, text, uuid[], uuid[]) from public, anon;
revoke execute on function public.reset_member_visibility(uuid, uuid) from public, anon;

grant execute on function public.place_items(uuid, uuid, uuid[], uuid[]) to authenticated, service_role;
grant execute on function public.get_next_item_position(uuid, uuid) to authenticated, service_role;
grant execute on function public.get_reference_quotes(uuid) to authenticated, service_role;
grant execute on function public.get_visibility_rules(uuid) to authenticated, service_role;
grant execute on function public.set_role_visibility(uuid, text, uuid[], uuid[]) to authenticated, service_role;
grant execute on function public.set_member_visibility(uuid, uuid, text, uuid[], uuid[]) to authenticated, service_role;
grant execute on function public.reset_member_visibility(uuid, uuid) to authenticated, service_role;
