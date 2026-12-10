import { createInterface } from 'node:readline/promises';
import { writeFile } from 'node:fs/promises';
const prompt = createInterface({ input: process.stdin, output: process.stdout });
try {
  const supabaseUrl = (await prompt.question('Supabase project URL: ')).trim().replace(/\/$/, '');
  const supabaseKey = (await prompt.question('Supabase publishable key (or legacy anon key): ')).trim();
  const url = new URL(supabaseUrl);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co')) throw new Error('Use your https://PROJECT.supabase.co project URL.');
  let legacyAnon = false;
  try { legacyAnon = JSON.parse(Buffer.from(supabaseKey.split('.')[1], 'base64url').toString()).role === 'anon'; } catch {}
  if (!supabaseKey.startsWith('sb_publishable_') && !legacyAnon) throw new Error('Use a publishable key or an anon key. Secret and service-role keys are not allowed.');
  await writeFile(new URL('../config.js', import.meta.url), '// Public Supabase browser configuration. Protected by Row Level Security.\nwindow.WISHTREE_CONFIG = ' + JSON.stringify({ supabaseUrl, supabaseKey }, null, 2) + ';\n');
  console.log('Connected configuration saved. Run npm start to preview, or git add config.js && git commit -m "Connect Supabase" && git push origin main to publish.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { prompt.close(); }
