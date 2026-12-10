// One-off live-connection check for the Deaf Association admin.
// Reads .env (never prints the key), creates the Supabase client the
// same way src/lib/supabase.ts does, and verifies the connection +
// auth handshake. Run with: node scripts/check-live.mjs
// Before schema.sql is run, the data query is EXPECTED to fail with
// "table does not exist" (PGRST205) — that still proves the API
// gateway, project ref and anon key are accepted. After schema.sql +
// seed.sql are run, the same script reports the table as readable.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = {}
for (const line of readFileSync(
  new URL('../.env', import.meta.url),
  'utf8',
).split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}

const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('FAIL: .env is missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}
console.log('project URL:', url)
console.log('anon key present:', key.length > 0, '| format:', key.startsWith('eyJ') ? 'legacy JWT' : 'other')

const supabase = createClient(url, key)

// 1. Auth handshake — should succeed with no session (nobody signed in).
const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
if (sessionError) {
  console.error('FAIL: auth.getSession error:', sessionError.message)
  process.exit(1)
}
console.log('auth.getSession: ok, session =', sessionData.session === null ? 'null (expected — nobody signed in)' : 'present')

// 2. REST query against the updates table.
const { data: rows, error: restError } = await supabase.from('updates').select('id').limit(1)
if (!restError) {
  console.log(`PASS: updates table exists and is readable (returned ${rows?.length ?? 0} row(s) in this sample). Schema is live.`)
} else {
  console.log('rest query error code:', restError.code, '| message:', restError.message)
  if (restError.code === 'PGRST205' || /Could not find the table/.test(restError.message)) {
    console.log('PASS: connection + auth handshake work; "table does not exist" is expected until schema.sql is run.')
  } else {
    console.error('FAIL: unexpected REST error — check the project URL and anon key.')
    process.exit(1)
  }
}
