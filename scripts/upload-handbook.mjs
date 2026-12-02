// One-time uploader: puts the Delegate Handbook PDF into the PRIVATE
// `publications` storage bucket so it is only reachable via signed URLs.
//
// Usage (from the project root):
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-handbook.mjs
//
// Requires @supabase/supabase-js (already a project dependency).

import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')
  process.exit(1)
}

const localPath = 'handbook/ITPLC_2027_Delegate_Handbook.pdf'
const bytes = await readFile(localPath)

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
})

const { error } = await supabase.storage
  .from('publications')
  .upload('ITPLC_2027_Delegate_Handbook.pdf', bytes, { contentType: 'application/pdf', upsert: true })

if (error) {
  console.error('Upload failed:', error.message)
  process.exit(1)
}

console.log('Handbook uploaded to publications/ITPLC_2027_Delegate_Handbook.pdf')