alter table public.node_comments
  add column parent_id uuid references public.node_comments(id),
  add column deleted_at timestamptz,
  drop constraint node_comments_text_check,
  add constraint node_comments_text_check check (deleted_at is not null or length(trim(text)) > 0);

create index node_comments_parent_id_idx on public.node_comments(parent_id) where parent_id is not null;

alter table public.deleted_node_comments
  add column parent_id uuid,
  add column comment_deleted_at timestamptz;

create or replace function public.validate_node_comment_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.node_comments p
    where p.id = new.parent_id
      and p.node_id = new.node_id
      and p.parent_id is null
  ) then
    raise exception 'A reply answers a top-level comment on the same node' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger on_node_comment_validating
  before insert on public.node_comments
  for each row
  execute function public.validate_node_comment_parent();

create or replace function public.mark_node_comment_edited()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.deleted_at is distinct from old.deleted_at
    or (new.text is not distinct from old.text and new.rich_text is not distinct from old.rich_text) then
    return new;
  end if;

  if old.deleted_at is not null then
    raise exception 'A deleted comment cannot be rewritten' using errcode = '42501';
  end if;

  new.edited_at = now();

  return new;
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
    and public.has_workspace_permission(
      (select t.workspace_id from public.threads t where t.id = kept.thread_id),
      'comment'
    );
$$;

create or replace function public.keep_deleted_node_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  node_thread_id uuid;
  is_node_live boolean;
begin
  select n.thread_id into node_thread_id from public.canvas_nodes n where n.id = old.node_id;
  is_node_live := found;

  if not is_node_live then
    select d.thread_id into node_thread_id
    from public.deleted_canvas_nodes d
    where d.id = old.node_id and d.deleted_by = auth.uid();
  end if;

  if auth.uid() is not null and node_thread_id is not null then
    perform public.forget_expired_deletions();

    delete from public.deleted_node_comments where id = old.id;

    insert into public.deleted_node_comments (
      id, thread_id, node_id, parent_id, text, rich_text, author_id, created_at, edited_at, comment_deleted_at,
      deleted_by
    )
    values (
      old.id, node_thread_id, old.node_id, old.parent_id, old.text, old.rich_text, old.author_id, old.created_at,
      old.edited_at, old.deleted_at, auth.uid()
    );
  end if;

  if is_node_live and exists (select 1 from public.node_comments r where r.parent_id = old.id) then
    update public.node_comments
    set text = '', rich_text = null, deleted_at = coalesce(old.deleted_at, now())
    where id = old.id;

    return null;
  end if;

  return old;
end;
$$;

create or replace function public.restore_deleted_node_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  kept public.deleted_node_comments;
begin
  select * into kept
  from public.deleted_node_comments
  where id = new.id and deleted_at >= public.deleted_content_cutoff();

  if not found then
    new.deleted_at = null;

    return new;
  end if;

  if kept.deleted_by is distinct from auth.uid() then
    raise exception 'This id is reserved for restoring a deleted comment' using errcode = '23505';
  end if;

  if not public.can_restore_node_comment_text(kept) then
    new.text = kept.text;
    new.rich_text = kept.rich_text;
  end if;

  new.node_id = kept.node_id;
  new.parent_id = kept.parent_id;
  new.author_id = kept.author_id;
  new.created_at = kept.created_at;
  new.deleted_at = kept.comment_deleted_at;

  if new.text is distinct from kept.text or new.rich_text is distinct from kept.rich_text then
    new.edited_at = now();
  else
    new.edited_at = kept.edited_at;
  end if;

  return new;
end;
$$;

create or replace function public.restore_node_comment(p_comment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  kept public.deleted_node_comments;
begin
  select * into kept
  from public.deleted_node_comments
  where id = p_comment_id
    and deleted_by = auth.uid()
    and deleted_at >= public.deleted_content_cutoff();

  if not found
    or not public.can_restore_node_comment_text(kept)
    or not exists (select 1 from public.node_comments c where c.id = p_comment_id and c.deleted_at is not null) then
    raise exception 'This comment cannot be restored' using errcode = '42501';
  end if;

  update public.node_comments
  set text = kept.text, rich_text = kept.rich_text, edited_at = kept.edited_at, deleted_at = null
  where id = p_comment_id;

  delete from public.deleted_node_comments where id = p_comment_id;
end;
$$;

grant insert (parent_id) on public.node_comments to authenticated;

revoke execute on function public.can_restore_node_comment_text(public.deleted_node_comments) from public, anon, authenticated;

revoke execute on function public.restore_node_comment(uuid) from public;
grant execute on function public.restore_node_comment(uuid) to authenticated, service_role;
