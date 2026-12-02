// Encrypts a trip feed for the public repo. Used by the Claude run that answers a trip request.
//   TRIP_KEY=<k from public.trip_key> node tools/trip-encrypt.mjs plain.json data/trips/<trip id>.json
// The key comes from Supabase at run time and is never written to disk or the repo.
// Output: {"v":1,"iv":"…","ct":"…"} (AES-256-GCM, tag appended, which is what the browser expects).
import {readFileSync, writeFileSync} from 'node:fs';
import {randomBytes, createCipheriv} from 'node:crypto';
const [src, out] = process.argv.slice(2);
const key = Buffer.from(process.env.TRIP_KEY || '', 'base64');
if (!src || !out || key.length !== 32) { console.error('Usage: TRIP_KEY=… node tools/trip-encrypt.mjs plain.json data/trips/<id>.json'); process.exit(1); }
const plain = JSON.stringify(JSON.parse(readFileSync(src, 'utf8')));
const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([c.update(plain, 'utf8'), c.final(), c.getAuthTag()]);
writeFileSync(out, JSON.stringify({v: 1, iv: iv.toString('base64'), ct: ct.toString('base64')}) + '\n');
console.log(`Encrypted ${src} -> ${out} (${ct.length} bytes)`);
