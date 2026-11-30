create or replace function public.get_lifetime_visit_counts()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  with events as (
    select
      case
        when lower(btrim(country)) in ('mo', 'macao', 'macau') then 'Macau'
        else nullif(btrim(country), '')
      end as country,
      nullif(btrim(region), '') as region,
      nullif(btrim(city), '') as city,
      lat,
      lng,
      occurred_at
    from public.visit_events
  ), locations as (
    select
      country,
      region,
      city,
      avg(lat) filter (where lat is not null and lng is not null) as lat,
      avg(lng) filter (where lat is not null and lng is not null) as lng,
      count(*) as count,
      min(occurred_at) as first_recorded_at
    from events
    group by country, region, city
  )
  select jsonb_build_object(
    'total', coalesce(sum(count), 0)::bigint,
    'firstRecordedAt', min(first_recorded_at),
    'data', coalesce(jsonb_agg(
      jsonb_build_object(
        'country', country,
        'region', region,
        'city', city,
        'lat', lat,
        'lng', lng,
        'count', count
      ) order by count desc, country, region, city
    ), '[]'::jsonb)
  )
  from locations;
$function$;

revoke execute on function public.get_lifetime_visit_counts() from public, anon, authenticated;
grant execute on function public.get_lifetime_visit_counts() to service_role;
