alter table public.canvas_edges
  add column kind text not null default 'ordinary' check (kind in ('ordinary', 'objection')),
  drop constraint canvas_edges_source_node_id_target_node_id_key,
  add constraint canvas_edges_source_node_id_target_node_id_kind_key unique (source_node_id, target_node_id, kind);

grant insert (kind) on public.canvas_edges to authenticated;

alter policy "editors insert canvas edges"
  on public.canvas_edges
  with check (
    public.has_workspace_permission(
      (select t.workspace_id from public.threads t where t.id = canvas_edges.thread_id),
      'edit_canvas'
    )
    and created_by = auth.uid()
    and exists (
      select 1 from public.canvas_nodes sn
      where sn.id = canvas_edges.source_node_id and sn.thread_id = canvas_edges.thread_id
    )
    and exists (
      select 1 from public.canvas_nodes tn
      where tn.id = canvas_edges.target_node_id and tn.thread_id = canvas_edges.thread_id
    )
    and (
      canvas_edges.kind = 'ordinary'
      or not exists (
        select 1 from public.canvas_nodes qn
        where qn.id in (canvas_edges.source_node_id, canvas_edges.target_node_id)
          and qn.type = 'question-node'
      )
    )
  );
