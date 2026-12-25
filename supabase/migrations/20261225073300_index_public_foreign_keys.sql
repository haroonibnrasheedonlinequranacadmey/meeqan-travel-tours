do $$
declare r record;
begin
  for r in
    select n.nspname as schema_name,
           c.relname as table_name,
           con.conname as constraint_name,
           string_agg(format('%I', a.attname), ', ' order by k.ord) as columns_sql
    from pg_constraint con
    join pg_class c on c.oid=con.conrelid
    join pg_namespace n on n.oid=c.relnamespace
    cross join lateral unnest(con.conkey) with ordinality as k(attnum,ord)
    join pg_attribute a on a.attrelid=c.oid and a.attnum=k.attnum
    where con.contype='f' and n.nspname='public'
    group by n.nspname,c.relname,con.conname
  loop
    execute format(
      'create index if not exists %I on %I.%I (%s)',
      left('idx_'||r.table_name||'_'||r.constraint_name, 60),
      r.schema_name,
      r.table_name,
      r.columns_sql
    );
  end loop;
end;
$$;
