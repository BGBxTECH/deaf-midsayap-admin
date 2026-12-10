// Deaf Association of Midsayap — Admin. Demo data-layer smoke test.
//
// Bundles src/lib/demo.ts with esbuild (vite's bundled esbuild) and
// exercises it in Node: seed, login, register + approval, update CRUD,
// photo CRUD, reorder, cover, delete cascade, reset. No browser, no
// network, no Supabase needed. Run with `npm run smoke`.

import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = new URL('..', import.meta.url).pathname
const esbuild = join(root, 'node_modules', '.bin', 'esbuild')
const outDir = mkdtempSync(join(tmpdir(), 'dam-admin-smoke-'))
const outFile = join(outDir, 'demo.mjs')

execFileSync(
  esbuild,
  [
    join(root, 'src', 'lib', 'demo.ts'),
    '--bundle',
    '--format=esm',
    '--platform=node',
    '--outfile=' + outFile,
    '--log-level=error',
  ],
  { stdio: 'inherit' },
)

const demo = await import(pathToFileURL(outFile).href)

let passed = 0
function check(name, cond) {
  if (!cond) {
    console.error('FAIL: ' + name)
    process.exitCode = 1
  } else {
    passed++
    console.log('ok: ' + name)
  }
}
function throws(name, fn) {
  try {
    fn()
    check(name, false)
  } catch {
    check(name, true)
  }
}

// --- Seed ---------------------------------------------------------------
const state = demo.loadDemoState()
check('seed has 6 updates', state.updates.length === 6)
check(
  'seed titles are the 6 live updates',
  [
    'Anniversary & Christmas Party',
    'New FSL: Midsayap — Wearing a Hat on Head',
    'Celebrating the International Day of Persons with Disabilities',
    'Sinugba Festival 2026 — Pista sa Banwa',
    'Civic Parade — Opening Salvo',
    'Deaf Awareness Week — Beyond Silence',
  ].every((t) => state.updates.some((u) => u.title === t)),
)
check('all seeded updates are published', state.updates.every((u) => u.status === 'published'))
check('seed has no photos', state.photos.length === 0)
check('seed has only the demo officer', state.profiles.length === 1)
check(
  'DAW update has no event_date (range is in the body)',
  state.updates.find((u) => u.title.startsWith('Deaf Awareness'))?.event_date === null,
)
check(
  'list order is event_date desc, nulls last (DAW last)',
  demo.demoListUpdates().map((u) => u.title).join('|') ===
    [
      'Anniversary & Christmas Party',
      'New FSL: Midsayap — Wearing a Hat on Head',
      'Celebrating the International Day of Persons with Disabilities',
      'Sinugba Festival 2026 — Pista sa Banwa',
      'Civic Parade — Opening Salvo',
      'Deaf Awareness Week — Beyond Silence',
    ].join('|'),
)

// --- Auth ---------------------------------------------------------------
const admin = demo.demoLogin('demo@deaf-midsayap.local', 'demo1234')
check('demo login works', admin.email === 'demo@deaf-midsayap.local' && admin.role === 'admin' && admin.approved)
throws('wrong password rejected', () => demo.demoLogin('demo@deaf-midsayap.local', 'nope'))
throws('unknown email rejected', () => demo.demoLogin('nobody@example.com', 'demo1234'))

const reg = demo.demoRegister('Test Officer', 'test@example.com', 'secret123')
check('new registration starts unapproved', reg.user.approved === false)
throws(
  'unapproved account cannot log in',
  () => demo.demoLogin('test@example.com', 'secret123'),
)
throws('duplicate email rejected', () =>
  demo.demoRegister('Again', 'test@example.com', 'secret123'),
)
const approved = demo.demoSetApproved(reg.user.id, true)
check('approval flips the flag', approved.approved === true)
const loggedIn = demo.demoLogin('test@example.com', 'secret123')
check('approved account can log in', loggedIn.full_name === 'Test Officer')
const promoted = demo.demoSetRole(reg.user.id, 'admin')
check('role change works', promoted.role === 'admin')

// --- Update CRUD ----------------------------------------------------------
const created = demo.demoCreateUpdate(
  {
    title: 'Smoke Test Event',
    type: 'event',
    event_date: '2027-01-15',
    venue: 'Test Venue',
    body: 'Smoke test body.',
    status: 'draft',
  },
  admin.id,
)
check('create returns the update', created.id.length > 0 && created.status === 'draft')
check('list now has 7 updates', demo.demoListUpdates().length === 7)
const edited = demo.demoUpdateUpdate(created.id, { status: 'published', title: 'Smoke Test Event (edited)' })
check('edit updates fields', edited.status === 'published' && edited.title === 'Smoke Test Event (edited)')
check('get returns edited update', demo.demoGetUpdate(created.id)?.title === 'Smoke Test Event (edited)')

// --- Photo CRUD -----------------------------------------------------------
const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const p1 = demo.demoAddPhoto(created.id, tinyPng, 'First', 'a.png')
const p2 = demo.demoAddPhoto(created.id, tinyPng, 'Second', 'b.png')
const p3 = demo.demoAddPhoto(created.id, tinyPng, 'Third', 'c.png')
check('3 photos added', demo.demoListPhotos(created.id).length === 3)
check('photos ordered 0,1,2', demo.demoListPhotos(created.id).map((p) => p.sort_order).join(',') === '0,1,2')
demo.demoReorderPhotos(created.id, [p3.id, p1.id, p2.id])
check(
  'reorder works',
  demo.demoListPhotos(created.id).map((p) => p.id).join(',') === [p3.id, p1.id, p2.id].join(','),
)
const withCover = demo.demoSetCover(created.id, p2.id)
check('set cover stores the photo URL', withCover.cover_photo_url === p2.public_url)
const captioned = demo.demoUpdatePhoto(p1.id, { caption: 'Updated caption' })
check('caption edit works', captioned.caption === 'Updated caption')
demo.demoDeletePhoto(p2.id)
check('delete photo removes it', demo.demoListPhotos(created.id).length === 2)
check(
  'deleting the cover clears it',
  demo.demoGetUpdate(created.id)?.cover_photo_url === null,
)
check(
  'remaining photos re-numbered',
  demo.demoListPhotos(created.id).map((p) => p.sort_order).join(',') === '0,1',
)

// --- Delete cascade + reset ----------------------------------------------
demo.demoDeleteUpdate(created.id)
check('delete update removes it', demo.demoGetUpdate(created.id) === null)
check('delete update removes its photos', demo.demoListPhotos(created.id).length === 0)
check('list back to 6 updates', demo.demoListUpdates().length === 6)
demo.resetDemoState()
const reset = demo.loadDemoState()
check('reset re-seeds 6 updates', reset.updates.length === 6)
check('reset clears profiles to demo officer', reset.profiles.length === 1)

console.log(`\n${passed} checks passed.`)
