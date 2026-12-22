-- Detail bisnis yang dulu hanya tersimpan di catatan 121 disalin ke profil. Hanya mengisi yang kosong, catatan aslinya tidak diubah.
UPDATE "profiles" p SET "data" = x.isi || coalesce(p."data", '{}'::jsonb)
FROM (
  SELECT profile_id, jsonb_object_agg(ke, nilai) AS isi FROM (
    SELECT DISTINCT ON (s.profile_id, m.ke) s.profile_id, m.ke, m.nilai
    FROM "sessions_121" s
    CROSS JOIN LATERAL (VALUES
      ('bread', s.catatan->>'bread'), ('cheese', s.catatan->>'cheese'), ('meat', s.catatan->>'meat'),
      ('triggerWords', s.catatan->>'trigger'), ('contohKlien', s.catatan->>'klien'),
      ('goodReferral', s.catatan->>'good'), ('badReferral', s.catatan->>'bad'),
      ('siapaDikenal', s.siapa_dikenal), ('cocokKlien', s.cocok_jadi_klien)
    ) AS m(ke, nilai)
    WHERE coalesce(trim(m.nilai), '') <> ''
    ORDER BY s.profile_id, m.ke, s.tanggal DESC, s.created_at DESC
  ) t GROUP BY profile_id
) x WHERE x.profile_id = p.id;
