-- ============================================================================
-- Deaf Association of Midsayap — Admin. Seed data (run AFTER schema.sql)
-- ============================================================================
-- The 6 updates already live on the public site, as published rows.
-- Metadata only (title, type, event date, venue, body) — NO photos, NO
-- invented content. Bodies use only the facts supplied. No officers are
-- seeded: the first officer registers in-app and is approved with the
-- SQL snippet in supabase/INTEGRATION.md.
--
-- All six were added to the public site on 2026-12-10, so created_at /
-- updated_at use that day. Deaf Awareness Week has no single date (the
-- poster says November 10–16, no year stated), so its event_date is NULL
-- and the range is written in the body instead.
-- ============================================================================

insert into public.updates
  (title, type, event_date, venue, body, status, created_at, updated_at)
values
  (
    'Anniversary & Christmas Party',
    'event',
    '2026-12-26',
    'Blue Palm Mountains Resort, Libungan',
    'To all members of the Deaf Association of Midsayap, you are warmly invited to celebrate our Anniversary and Christmas Party!

Registration Fee:
- Non-Members: ₱250
- Members: ₱300

Exchange Gift: ₱100–₱200 per person

Let’s come together and celebrate this special occasion filled with joy, gratitude, friendship, unity, and blessings. We look forward to seeing everyone and making wonderful memories together!

Advance Merry Christmas and Happy New Year to all!',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  ),
  (
    'New FSL: Midsayap — Wearing a Hat on Head',
    'news',
    '2026-12-09',
    null,
    'Watch the FSL story of where the name “Midsayap” comes from — told in Filipino Sign Language. The story covers three origins: the shape of the land, the Maguindanaon grammar, and the legend of the Kadsayap dance.

— Adviser Ruby Grace',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  ),
  (
    'Celebrating the International Day of Persons with Disabilities',
    'event',
    '2026-12-03',
    'Mega Market Event Center, Midsayap',
    'Celebrating the International Day of Persons with Disabilities! A day to recognize their strength, appreciate their abilities, and promote equality, inclusion, and respect for everyone.

With the Municipality of Midsayap — Municipal Social Welfare and Development Office.',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  ),
  (
    'Sinugba Festival 2026 — Pista sa Banwa',
    'event',
    '2026-11-20',
    '2F Mega Market Activity Center, Midsayap',
    'Sinugba Festival 2026 — celebrating the 90th Founding Anniversary of the Municipality of Midsayap.

Theme: “Mula sa Pangarap, Tungo sa Mas Maunlad na Hinaharap”

Pista sa Banwa.',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  ),
  (
    'Civic Parade — Opening Salvo',
    'event',
    '2026-11-11',
    'Midsayap Municipal Plaza',
    'A wonderful day of unity, inclusion, and community! Proud to join the Civic Parade together with the officers and members of the Deaf and PWD communities.

Sinugba Festival 2026 · 90th Founding Anniversary of the Municipality of Midsayap · Trade Fair and Food Park.',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  ),
  (
    'Deaf Awareness Week — Beyond Silence',
    'announcement',
    null,
    null,
    'November 10–16

Every child deserves to be heard, understood, and included, no matter how they communicate.

In celebration of Deaf Awareness Week, the National Authority for Child Care (NACC) stands with the Deaf community in promoting awareness, understanding, respect, and equal opportunities for every child.

Every Deaf child deserves the chance to grow, learn, and thrive in a safe, loving, and supportive family.

Let us continue creating a world where every child feels accepted, valued, and included.',
    'published',
    '2026-12-10 12:00:00+08',
    '2026-12-10 12:00:00+08'
  );
