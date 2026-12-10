import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSupabaseUrl } from './supabase-config.mjs';

test('accept project URLs copied with quotes, whitespace, trailing slash, or missing https', () => {
  for (const input of ['https://myproject.supabase.co', ' https://myproject.supabase.co/ ', '"https://myproject.supabase.co"', "'https://myproject.supabase.co/'", '`https://myproject.supabase.co`', 'myproject.supabase.co']) {
    assert.equal(normalizeSupabaseUrl(input), 'https://myproject.supabase.co');
  }
});
test('convert a copied Supabase project dashboard URL', () => {
  assert.equal(normalizeSupabaseUrl('https://supabase.com/dashboard/project/myproject/settings/api'), 'https://myproject.supabase.co');
});
test('reject unrelated URLs, connection strings, and malformed URLs with an explanation', () => {
  for (const input of ['', 'not a url', 'https://schoi2032.github.io/wishtree/', 'https://supabase.com/dashboard', 'postgres://user:password@db.myproject.supabase.co:5432/postgres', 'http://myproject.supabase.co', 'https://myproject.supabase.co.evil.example', 'https://myproject.supabase.co/rest/v1', 'https://user:password@myproject.supabase.co']) {
    assert.throws(() => normalizeSupabaseUrl(input), /project URL|Project URL|URL is empty/);
  }
});
