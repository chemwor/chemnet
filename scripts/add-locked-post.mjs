// Insert a password-protected blog post. The body is encrypted here, so
// neither the plaintext nor the password is stored in Supabase or the repo.
//
//   SUPABASE_SERVICE_ROLE_KEY=... node scripts/add-locked-post.mjs <post.json> <password>
//
// post.json: { title, filename?, created_at, content, note? }

import { readFileSync } from 'node:fs'
import { webcrypto as crypto } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const [file, password] = process.argv.slice(2)
if (!file || !password) {
  console.error('usage: node scripts/add-locked-post.mjs <post.json> <password>')
  process.exit(1)
}

const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!serviceKey) {
  console.error('Set SUPABASE_SERVICE_ROLE_KEY (supabase projects api-keys --project-ref cxbfuzqjlqipjyinhzqv)')
  process.exit(1)
}

const sb = createClient('https://cxbfuzqjlqipjyinhzqv.supabase.co', serviceKey)

const b64 = (buf) => Buffer.from(buf).toString('base64')

async function encrypt(text) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
  )
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text))
  return `enc:v1:${b64(salt)}:${b64(iv)}:${b64(ct)}`
}

const post = JSON.parse(readFileSync(file, 'utf8'))

const { data, error } = await sb.from('blog_posts').insert({
  title: post.title,
  filename: post.filename || `${post.title}.doc`,
  content: await encrypt(post.content),
  raw: null,
  note: post.note || null,
  layer: 1,
  published: true,
  created_at: post.created_at,
}).select()

if (error) {
  console.error('Insert failed:', error.message)
  process.exit(1)
}

console.log('Inserted locked post:', data[0].id, 'created_at:', data[0].created_at)
