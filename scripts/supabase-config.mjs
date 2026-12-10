export function normalizeSupabaseUrl(input) {
  let value = input.trim().replace(/^["'`]|["'`]$/g, '').trim();
  if (!value) throw new Error('The URL is empty. Paste your Supabase project URL.');
  if (/^[a-z0-9-]+\.supabase\.co\/?$/i.test(value)) value = `https://${value}`;
  let url;
  try { url = new URL(value); }
  catch { throw new Error('Use your project URL, for example https://abcdefghijklmnopqrst.supabase.co.'); }
  const dashboardProject = url.hostname === 'supabase.com' && url.pathname.match(/^\/dashboard\/project\/([a-z0-9-]+)(?:\/|$)/i);
  if (dashboardProject && url.protocol === 'https:') return `https://${dashboardProject[1].toLowerCase()}.supabase.co`;
  if (url.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) || url.username || url.password || url.port || (url.pathname !== '/' && url.pathname !== '') || url.search || url.hash) {
    throw new Error('Use the Project URL from your Supabase project’s Connect dialog. It should look like https://abcdefghijklmnopqrst.supabase.co, not a GitHub URL or database connection string.');
  }
  return url.origin;
}
