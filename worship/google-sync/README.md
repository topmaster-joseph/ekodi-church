# Google 주보 원본 → 웹 주보 자동 반영

목사님 Google 계정의 Apps Script가 1분마다 마이페이지에 등록된 주보 원본(Google Docs)을 확인합니다.
원본이 바뀌었으면 `parse-bulletin.js`로 웹 주보 항목(매일묵상 본문, 교회소식, 섬기는 이, 통계, 예배위원,
협력기관, 적용질문, 찬양 제목, 본문·설교 제목)을 뽑아 `church_worship_sync_bulletin`으로 저장하고,
공개 예배 페이지(`worship/bulletin-data.js`)가 다음 로드 때 그대로 보여 줍니다.

- 원본 문서는 공유하지 않습니다(비공개 유지). 동기화 키는 Drive 안의 스크립트 사본에만 있습니다.
- 개인 건강·회복 기도제목 줄은 원본에만 남고 웹에는 나가지 않습니다(파서와 DB 함수에서 두 번 제외).
- 찬양은 제목만 반영합니다. 악보는 Google PPT에만 둡니다.
- 공개 여부는 기존처럼 최종 검토·공개 승인(is_published)을 따릅니다.

## Database (Supabase renzehysxirjilvdxacv, applied 2026-11-29)

```sql
create table if not exists public.church_worship_sync_keys (
  key_hash text primary key,
  label text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.church_worship_sync_keys enable row level security;
revoke all on public.church_worship_sync_keys from anon, authenticated;

create or replace function public.church_worship_sync_key_ok(p_key text)
returns boolean language sql security definer set search_path = '' as $$
  select exists (select 1 from public.church_worship_sync_keys
                 where key_hash = encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex'))
$$;
revoke all on function public.church_worship_sync_key_ok(text) from public, anon, authenticated;

create or replace function public.church_worship_sync_targets(p_key text)
returns table (service_date date, bulletin_url text)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.church_worship_sync_key_ok(p_key) then
    raise exception 'invalid sync key' using errcode = '42501';
  end if;
  return query
    select s.service_date, s.bulletin_url from public.church_worship_sources s
    where s.service_type = 'sunday' and s.bulletin_url is not null
      and s.service_date between current_date - 7 and current_date + 21
    order by s.service_date;
end $$;

create or replace function public.church_worship_sync_bulletin(
  p_key text, p_date date, p_bulletin jsonb, p_songs text, p_source_updated timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_health constant text := '(회복|치유|투병|수술|입원|퇴원|병상|병원|질병|투석|항암|암\s*진단|건강을\s*위해|쾌유)';
  v_clean jsonb := '{}'::jsonb;
  v_ann jsonb; v_dropped int := 0; v_order jsonb := '{}'::jsonb; k text;
begin
  if not public.church_worship_sync_key_ok(p_key) then
    raise exception 'invalid sync key' using errcode = '42501';
  end if;
  if p_date is null or p_bulletin is null or jsonb_typeof(p_bulletin) <> 'object'
     or length(p_bulletin::text) > 20000 or length(coalesce(p_songs, '')) > 2000 then
    raise exception 'invalid bulletin payload' using errcode = '22023';
  end if;
  foreach k in array array['week', 'serve', 'stats', 'committee', 'sponsors', 'questions'] loop
    if jsonb_typeof(p_bulletin -> k) = 'array' then v_clean := v_clean || jsonb_build_object(k, p_bulletin -> k); end if;
  end loop;
  if jsonb_typeof(p_bulletin -> 'announce') = 'array' then
    select coalesce(jsonb_agg(to_jsonb(x)) filter (where x !~ v_health), '[]'::jsonb),
           count(*) filter (where x ~ v_health)
      into v_ann, v_dropped
      from jsonb_array_elements_text(p_bulletin -> 'announce') as x;
    v_clean := v_clean || jsonb_build_object('announce', v_ann);
  end if;
  if jsonb_typeof(p_bulletin -> 'order') = 'object' then
    foreach k in array array['말씀봉독', '말씀선포'] loop
      if jsonb_typeof(p_bulletin -> 'order' -> k) = 'string' then
        v_order := v_order || jsonb_build_object(k, left(p_bulletin -> 'order' ->> k, 200));
      end if;
    end loop;
    v_clean := v_clean || jsonb_build_object('order', v_order);
  end if;
  update public.church_worship_materials m
     set bulletin = coalesce(m.bulletin, '{}'::jsonb) || v_clean
           || jsonb_build_object('_sync', jsonb_build_object('at', now(), 'source_updated', p_source_updated, 'dropped', v_dropped)),
         songs = case when coalesce(btrim(p_songs), '') <> '' and p_songs !~ v_health then p_songs else m.songs end,
         updated_at = now()
   where m.service_type = 'sunday' and m.service_date = p_date;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_row'); end if;
  update public.church_worship_sync_keys
     set last_used_at = now()
   where key_hash = encode(extensions.digest(p_key, 'sha256'), 'hex');
  return jsonb_build_object('ok', true, 'dropped', v_dropped);
end $$;

revoke all on function public.church_worship_sync_targets(text) from public;
revoke all on function public.church_worship_sync_bulletin(text, date, jsonb, text, timestamptz) from public;
grant execute on function public.church_worship_sync_targets(text) to anon, authenticated;
grant execute on function public.church_worship_sync_bulletin(text, date, jsonb, text, timestamptz) to anon, authenticated;
```

The key row (`label = 'joseph@ekodi.kr apps script'`) is inserted separately; only its SHA-256 is stored.

## Sermon sync (2026-12-05)

```sql
alter table public.church_worship_materials add column if not exists sermon jsonb;

-- New name instead of changing church_worship_sync_targets (kept for older scripts).
create or replace function public.church_worship_sync_sources(p_key text)
returns table (service_date date, bulletin_url text, sermon_url text)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.church_worship_sync_key_ok(p_key) then
    raise exception 'invalid sync key' using errcode = '42501';
  end if;
  return query
    select s.service_date, s.bulletin_url, s.sermon_url from public.church_worship_sources s
    where s.service_type = 'sunday' and (s.bulletin_url is not null or s.sermon_url is not null)
      and s.service_date between current_date - 7 and current_date + 21
    order by s.service_date;
end $$;
revoke all on function public.church_worship_sync_sources(text) from public;
grant execute on function public.church_worship_sync_sources(text) to anon, authenticated;

create or replace function public.church_worship_sync_sermon(
  p_key text, p_date date, p_sermon jsonb, p_source_updated timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_pending constant text := '(확인\s*필요|^\s*[□■☐☑✓✔])';
  v_private constant text := '^(예배\s*전\s*확인|이번\s*주\s*매일묵상|봉사\s*예정)';
  v_sections jsonb := '[]'::jsonb; v_meta jsonb; v_sec jsonb; v_paras jsonb;
begin
  if not public.church_worship_sync_key_ok(p_key) then
    raise exception 'invalid sync key' using errcode = '42501';
  end if;
  if p_date is null or p_sermon is null or jsonb_typeof(p_sermon) <> 'object'
     or jsonb_typeof(p_sermon -> 'sections') <> 'array' or length(p_sermon::text) > 120000 then
    raise exception 'invalid sermon payload' using errcode = '22023';
  end if;
  for v_sec in select * from jsonb_array_elements(p_sermon -> 'sections') loop
    continue when jsonb_typeof(v_sec -> 'title') <> 'string' or jsonb_typeof(v_sec -> 'paras') <> 'array';
    continue when (v_sec ->> 'title') ~ v_private or (v_sec ->> 'title') ~ v_pending;
    select coalesce(jsonb_agg(to_jsonb(left(x, 4000))), '[]'::jsonb) into v_paras
      from jsonb_array_elements_text(v_sec -> 'paras') as x
     where btrim(x) <> '' and x !~ v_pending;
    continue when jsonb_array_length(v_paras) = 0;
    v_sections := v_sections || jsonb_build_array(jsonb_build_object('title', left(v_sec ->> 'title', 200), 'paras', v_paras));
  end loop;
  select coalesce(jsonb_agg(to_jsonb(left(x, 400))), '[]'::jsonb) into v_meta
    from jsonb_array_elements_text(case when jsonb_typeof(p_sermon -> 'meta') = 'array' then p_sermon -> 'meta' else '[]'::jsonb end) as x
   where btrim(x) <> '' and x !~ v_pending;
  update public.church_worship_materials m
     set sermon = jsonb_build_object(
           'sub', case when jsonb_typeof(p_sermon -> 'sub') = 'string' and (p_sermon ->> 'sub') !~ v_pending then left(p_sermon ->> 'sub', 200) else '' end,
           'meta', v_meta, 'sections', v_sections,
           '_sync', jsonb_build_object('at', now(), 'source_updated', p_source_updated)),
         updated_at = now()
   where m.service_type = 'sunday' and m.service_date = p_date;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_row'); end if;
  update public.church_worship_sync_keys set last_used_at = now()
   where key_hash = encode(extensions.digest(p_key, 'sha256'), 'hex');
  return jsonb_build_object('ok', true, 'sections', jsonb_array_length(v_sections));
end $$;
revoke all on function public.church_worship_sync_sermon(text, date, jsonb, timestamptz) from public;
grant execute on function public.church_worship_sync_sermon(text, date, jsonb, timestamptz) to anon, authenticated;
```

Also applied: announce lines and song lines containing "확인필요" are dropped by `church_worship_sync_bulletin`.

## Bulletin photo (approved by the pastor 2026-12-06)

The first picture in the Google 주보 is copied to the Drive folder "에코디 주보 사진"
and shared as "anyone with the link can view" (the original 주보 stays private).
`church_worship_sync_bulletin` accepts `photoUrl` (Drive thumbnail URL only) and
`photoCaption`, and sets `photo_url`, `photoCaption` and `photoMode = 'photo'`.

## Web edits back into the original (pastor's choice 2026-12-06)

Saving in 예배준비실 → 주보 앞·뒤 편집 (or the other bulletin editors) marks the row with
`bulletin._pendingOriginal`. Each minute the Apps Script asks `church_worship_sync_pending`,
writes those fields into the Google 주보 with `write-back.js` (only changed cells/lines;
hidden prayer lines and "확인필요" lines stay), confirms with `church_worship_sync_ack`,
and then reads the 주보 back as usual. While an edit is pending, `church_worship_sync_bulletin`
does not overwrite it.
