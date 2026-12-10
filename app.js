const $ = (selector) => document.querySelector(selector);
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ornaments = ['⭐', '❤️', '🎁', '🔔', '❄️', '🎀', '🍊', '🕊️'];
const themes = { evergreen: ['#376c50', '#28593f', '#1d4934'], frost: ['#83a6a0', '#5c8a89', '#477574'], rose: ['#ba8588', '#a76c76', '#8c5362'] };
let db, user, trees = [], filter = 'all', busy = false, routeVersion = 0, loadVersion = 0;
const modal = $('#modal');
let toastTimer;
function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4500); }
function showModal(html) { $('#modal-content').innerHTML = html; if (!modal.open) modal.showModal(); }
function errorMessage(error) { return error?.code === '42P01' || error?.code === 'PGRST205' ? 'The grove is not ready yet. Please try again shortly.' : error?.message || 'Something went wrong. Please try again.'; }
function renderEmpty(title, text, action = 'create', button = 'Plant the first tree') {
  $('#trees').className = 'trees';
  $('#trees').innerHTML = `<div class="empty"><span class="empty-spark a" aria-hidden="true">✧</span><span class="empty-spark b" aria-hidden="true">✧</span><span class="empty-spark c" aria-hidden="true">·</span><div class="empty-icon" aria-hidden="true">✉</div><h3>${escape(title)}</h3><p>${escape(text)}</p>${action ? `<button class="button" data-action="${action}"><span aria-hidden="true">＋</span> ${escape(button)}</button>` : ''}</div>`;
}
function authReady() {
  if (!db) { showModal('<div class="modal-mark">✧</div><h2 id="modal-title">A little magic is on its way.</h2><p>Sign-in is being connected. Please check back soon.</p>'); return false; }
  if (!user) { authModal(); return false; }
  return true;
}
function authModal(signup = false) {
  if (!db) { authReady(); return; }
  showModal(`<div class="modal-mark">✧</div><h2 id="modal-title">${signup ? 'Your little corner of magic.' : 'Welcome to Wishtree.'}</h2><p>${signup ? 'Make an account to plant a tree and leave wishes for your people.' : 'Log in to make your tree and send a little love.'}</p><form id="auth-form">${signup ? '<label class="field">Your name<input name="name" autocomplete="nickname" maxlength="40" required placeholder="What should we call you?"></label>' : ''}<label class="field">Email<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label><label class="field">Password<input name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="8" required placeholder="At least 8 characters"></label><p class="form-error" role="alert" hidden></p><button class="button" type="submit">${signup ? 'Create account' : 'Log in'}</button>${!signup ? '<button type="button" class="text-button" id="forgot">Forgot your password?</button>' : ''}</form><p class="auth-toggle">${signup ? 'Already have an account?' : 'New around here?'} <button class="text-button" id="toggle-auth">${signup ? 'Log in' : 'Create an account'}</button></p>`);
  $('#toggle-auth').onclick = () => authModal(!signup);
  if ($('#forgot')) $('#forgot').onclick = resetModal;
  $('#auth-form').onsubmit = async (event) => {
    event.preventDefault(); const form = event.target; const data = new FormData(form);
    await submit(form, async () => {
      const credentials = { email: data.get('email').trim(), password: data.get('password') };
      const result = signup ? await db.auth.signUp({ ...credentials, options: { data: { display_name: data.get('name').trim() }, emailRedirectTo: location.origin + location.pathname } }) : await db.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      modal.close();
      if (signup && !result.data.session) toast('Check your email to confirm your account, then log in.');
      else { user = result.data.user; renderAccount(); await loadTrees(); toast(signup ? 'Welcome to the grove! Your first tree is waiting to be planted.' : 'Welcome back!'); }
    });
  };
}
function resetModal() {
  showModal('<div class="modal-mark">✉</div><h2 id="modal-title">Let’s get you back in.</h2><p>We’ll send you a password reset link.</p><form id="reset-form"><label class="field">Email<input name="email" type="email" autocomplete="email" required></label><p class="form-error" role="alert" hidden></p><button class="button">Send reset link</button></form>');
  $('#reset-form').onsubmit = async (event) => { event.preventDefault(); const form = event.target; await submit(form, async () => { const { error } = await db.auth.resetPasswordForEmail(new FormData(form).get('email').trim(), { redirectTo: location.origin + location.pathname + '#reset-password' }); if (error) throw error; modal.close(); toast('Check your email for a password reset link.'); }); };
}
function passwordModal() {
  showModal('<h2 id="modal-title">A fresh start.</h2><form id="password-form"><label class="field">New password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><p class="form-error" role="alert" hidden></p><button class="button">Save password</button></form>');
  $('#password-form').onsubmit = async (event) => { event.preventDefault(); const form = event.target; await submit(form, async () => { const { error } = await db.auth.updateUser({ password: new FormData(form).get('password') }); if (error) throw error; modal.close(); location.hash = ''; toast('Password updated.'); }); };
}
async function submit(form, action) {
  const button = form.querySelector('[type="submit"],button:not([type="button"])'); const original = button.textContent; const error = form.querySelector('.form-error');
  button.disabled = true; button.textContent = 'One little moment…'; error.hidden = true;
  try { await action(); } catch (e) { error.textContent = errorMessage(e); error.hidden = false; }
  finally { button.disabled = false; button.textContent = original; }
}
function renderAccount() {
  $('#account').innerHTML = user ? `<div class="account-wrap"><button class="account-name text-button" data-action="mine">Hi, ${escape(user.user_metadata?.display_name || 'friend')}</button><button class="text-button" data-action="logout">Log out</button></div>` : '<button class="button small" data-action="login">Log in <span aria-hidden="true">✧</span></button>';
}
function createModal() {
  if (!authReady()) return;
  const own = trees.find((t) => t.owner_id === user.id);
  if (own) { location.hash = `tree/${own.id}`; route(); return; }
  let theme = 'evergreen';
  showModal(`<div class="modal-mark">♧</div><h2 id="modal-title">Make room for a little love.</h2><p>Give your tree a name. Your friends will bring the wishes.</p><form id="create-form"><label class="field">Your tree’s name<input name="name" maxlength="50" required placeholder="e.g. Shane’s little tree"></label><label class="field">A note for your visitors <span class="subtle">(optional)</span><textarea name="description" maxlength="180" placeholder="A little wish would make my day…" rows="2"></textarea></label><fieldset><legend>Pick your tree’s color</legend><div class="choices">${Object.keys(themes).map((name) => `<button type="button" class="choice theme-choice ${name === theme ? 'selected' : ''}" data-theme="${name}" aria-pressed="${name === theme}"><i style="--swatch:${themes[name][0]}"></i>${name[0].toUpperCase() + name.slice(1)}</button>`).join('')}</div></fieldset><p class="form-error" role="alert" hidden></p><button class="button" type="submit">Plant my tree</button></form>`);
  document.querySelectorAll('[data-theme]').forEach((button) => button.onclick = () => { theme = button.dataset.theme; document.querySelectorAll('[data-theme]').forEach((b) => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); }); });
  $('#create-form').onsubmit = async (event) => {
    event.preventDefault(); const form = event.target; const values = new FormData(form);
    await submit(form, async () => {
      const { data, error } = await db.from('wishtree_trees').insert({ owner_id: user.id, name: values.get('name').trim(), description: values.get('description').trim(), theme }).select().single();
      if (error) throw error; modal.close(); location.hash = `tree/${data.id}`; await loadTrees(); toast('Your tree is planted. Invite your favorite people!');
    });
  };
}
function treeArt(tree, wishes = []) {
  const colors = themes[tree.theme] || themes.evergreen;
  const spots = [[50,28],[41,40],[60,44],[32,55],[50,55],[68,59],[28,71],[43,70],[59,75],[75,76],[36,81],[52,84]];
  return `<div class="tree-art"><svg viewBox="0 0 300 330" role="img" aria-label="${escape(tree.name)}"><ellipse cx="150" cy="306" rx="107" ry="14" fill="#e3eadd"/><rect x="138" y="261" width="24" height="46" rx="3" fill="#9a7855"/><path d="M150 99 36 281Q150 306 264 281Z" fill="${colors[2]}"/><path d="M150 65 57 228Q150 256 243 228Z" fill="${colors[1]}"/><path d="M150 33 81 167Q150 194 219 167Z" fill="${colors[0]}"/><path d="m150 14 5.5 12 13 1.5-9.5 9 2.5 13-11.5-6.4-11.5 6.4 2.5-13-9.5-9 13-1.5Z" fill="#d8b15d"/><path d="M117 118q28 32 73 20M94 194q48 32 115 16M74 257q68 30 150 7" fill="none" stroke="#e8d6a0" stroke-width="2" opacity=".7"/>${[[133,114],[171,135],[111,199],[154,211],[192,214],[95,261],[141,270],[189,272]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f7d88c"/>`).join('')}</svg>${wishes.slice(0, 36).map((wish, index) => { const spot = spots[index % spots.length]; return `<button class="tree-ornament" data-wish="${wish.id}" style="left:${spot[0] + (index >= 12 ? (index % 2 ? 3 : -3) : 0)}%;top:${spot[1] + Math.floor(index / 12) * 3}%" aria-label="Wish from ${escape(wish.sender_name)}">${escape(wish.ornament)}</button>`; }).join('')}</div>`;
}
async function loadTrees() {
  const current = ++loadVersion;
  if (!db || !user) { trees = []; renderList(); return; }
  $('#trees').innerHTML = '<div class="empty"><div class="empty-icon" aria-hidden="true">✧</div><h3>A little moment…</h3><p>Finding your grove.</p></div>';
  try {
    const { data, error } = await db.from('wishtree_trees').select('*, wishtree_ornaments(count)').order('created_at', { ascending: false }).limit(500);
    if (current !== loadVersion) return;
    if (error) throw error; trees = data || []; await route();
  } catch (error) { if (current !== loadVersion) return; renderEmpty('The grove needs a moment.', errorMessage(error), 'retry', 'Try again'); }
}
function renderList() {
  $('#trees').className = 'trees';
  if (!user) { renderEmpty('A little magic starts with you.', 'The grove is waiting for its first tree. Log in and plant a little happiness.'); return; }
  const query = $('#search').value.trim().toLocaleLowerCase();
  const visible = trees.filter((tree) => (filter !== 'mine' || tree.owner_id === user.id) && tree.name.toLocaleLowerCase().includes(query));
  $('#tree-count').textContent = trees.length ? `${trees.length} ${trees.length === 1 ? 'tree' : 'trees'}, countless possibilities` : 'A little magic starts here';
  if (!visible.length) { renderEmpty(query ? 'No trees by that name. Yet.' : filter === 'mine' ? 'Your little corner is waiting.' : 'A little magic starts with you.', query ? 'Try another name or ask your friend for their tree link.' : filter === 'mine' ? 'Plant your tree and let your people fill it with love.' : 'No trees yet. Be the first to plant a little happiness.', query ? '' : 'create'); return; }
  $('#trees').className = 'trees grid';
  $('#trees').innerHTML = visible.map((tree) => `<a class="tree-card" href="#tree/${tree.id}">${treeArt(tree)}<h3>${escape(tree.name)}</h3><p>${tree.wishtree_ornaments?.[0]?.count || 0} wishes ${tree.owner_id === user.id ? '· Your tree' : '· Leave a little love'}</p></a>`).join('');
}
async function route() {
  const current = ++routeVersion;
  const id = location.hash.match(/^#tree\/([a-f\d-]{36})$/i)?.[1];
  if (!id) { renderList(); return; }
  if (!user) { renderEmpty('A wish is waiting to happen.', 'Log in to visit this tree and leave a little love.', 'login', 'Log in to visit'); return; }
  if (!db) return;
  try {
    const [{ data: tree, error }, { data: wishes, error: wishError }] = await Promise.all([
      db.from('wishtree_trees').select('*').eq('id', id).maybeSingle(),
      db.from('wishtree_ornaments').select('*, wishtree_messages(body)').eq('tree_id', id).order('created_at', { ascending: false })
    ]);
    if (current !== routeVersion) return;
    if (error || wishError) throw error || wishError;
    if (!tree) { renderEmpty('This tree isn’t here.', 'The link may be incorrect, or the tree has been removed.', 'home', 'Visit the grove'); return; }
    const own = tree.owner_id === user.id;
    const list = wishes || [];
    for (const wish of list) {
      if (wish.wishtree_messages && !Array.isArray(wish.wishtree_messages)) wish.wishtree_messages = [wish.wishtree_messages];
    }
    $('#trees').className = 'trees';
    $('#trees').innerHTML = `<div class="tree-detail"><button class="back" data-action="home">Back to the grove</button><h2>${escape(tree.name)}</h2><p>${escape(tree.description || 'A little tree, waiting for a little love.')}</p>${treeArt(tree, list)}<p>${list.length} ${list.length === 1 ? 'wish' : 'wishes'} hung with love</p><div class="actions">${own ? '' : '<button class="button" id="leave-wish">Leave a wish ♡</button>'}<button class="button ${own ? '' : 'secondary'}" id="share-tree">Copy tree link</button><button class="button secondary" id="refresh-tree">Refresh wishes</button></div>${own ? '<p class="subtle">Share your link to invite friends. Only you and each sender can read their message.</p>' : '<p class="subtle">Your message is just for the tree’s owner. Your name and ornament appear on the tree.</p>'}<div class="wish-list">${list.length ? list.map((wish) => { const message = wish.wishtree_messages?.[0]?.body; return `<article class="wish-item" id="wish-${wish.id}"><h3>${escape(wish.ornament)} From ${escape(wish.sender_name)}</h3><p>${message !== undefined ? escape(message) : 'A private wish for this tree’s owner. ♡'}</p><small>${new Date(wish.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small>${own || wish.sender_id === user.id ? `<button class="text-button" data-delete-wish="${wish.id}">Remove wish</button>` : ''}</article>`; }).join('') : '<p class="subtle" style="text-align:center">No wishes yet. The best things start small.</p>'}</div></div>`;
    if ($('#leave-wish')) $('#leave-wish').onclick = () => wishModal(tree);
    $('#share-tree').onclick = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#tree/' + tree.id); toast('Tree link copied. Send a little invitation!'); } catch { showModal(`<h2 id="modal-title">Share a little magic.</h2><label class="field">Your tree link<input readonly value="${escape(location.origin + location.pathname + '#tree/' + tree.id)}" onclick="this.select()"></label>`); } };
    $('#refresh-tree').onclick = () => route();
    document.querySelectorAll('[data-wish]').forEach((button) => button.onclick = () => document.getElementById(`wish-${button.dataset.wish}`).scrollIntoView({ behavior: 'smooth', block: 'center' }));
    document.querySelectorAll('[data-delete-wish]').forEach((button) => button.onclick = () => confirmRemove(button.dataset.deleteWish));
  } catch (error) { if (current === routeVersion) renderEmpty('This tree needs a moment.', errorMessage(error), 'retry', 'Try again'); }
}
function confirmRemove(id) {
  showModal('<h2 id="modal-title">Remove this wish?</h2><p>The ornament and its message will be removed from the tree.</p><form id="remove-form"><p class="form-error" role="alert" hidden></p><button class="button" type="submit">Remove wish</button></form>');
  $('#remove-form').onsubmit = async (event) => { event.preventDefault(); await submit(event.target, async () => { const { error } = await db.from('wishtree_ornaments').delete().eq('id', id); if (error) throw error; modal.close(); await route(); toast('Wish removed.'); }); };
}
function wishModal(tree) {
  if (!authReady()) return;
  let ornament = ornaments[0];
  showModal(`<div class="modal-mark">♡</div><h2 id="modal-title">A little wish for ${escape(tree.name)}.</h2><form id="wish-form"><fieldset><legend>Choose an ornament</legend><div class="choices">${ornaments.map((icon, i) => `<button class="choice ${i ? '' : 'selected'}" type="button" data-ornament="${i}" aria-pressed="${i === 0}" aria-label="${['Star', 'Heart', 'Gift', 'Bell', 'Snowflake', 'Bow', 'Orange', 'Dove'][i]}">${icon}</button>`).join('')}</div></fieldset><label class="field">Your name<input name="name" maxlength="40" required value="${escape(user.user_metadata?.display_name || '')}" placeholder="Sign your wish"></label><label class="field">Your wish<textarea name="body" maxlength="500" required placeholder="Something kind. Something you mean." rows="4"></textarea></label><p class="subtle">Your name appears on the ornament. Only you and the tree’s owner can read the message.</p><p class="form-error" role="alert" hidden></p><button class="button" type="submit">Hang my wish ♡</button></form>`);
  document.querySelectorAll('[data-ornament]').forEach((button) => button.onclick = () => { ornament = ornaments[Number(button.dataset.ornament)]; document.querySelectorAll('[data-ornament]').forEach((b) => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); }); });
  $('#wish-form').onsubmit = async (event) => { event.preventDefault(); const form = event.target; const data = new FormData(form); await submit(form, async () => { const { error } = await db.rpc('wishtree_send_wish', { target_tree: tree.id, signed_name: data.get('name').trim(), chosen_ornament: ornament, wish_body: data.get('body').trim() }); if (error) throw error; modal.close(); await route(); toast('Your wish is on the tree. A little love, delivered.'); }); };
}
document.addEventListener('click', async (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'login') authModal();
  if (action === 'create') createModal();
  if (action === 'home') { location.hash = ''; renderList(); }
  if (action === 'retry') await loadTrees();
  if (action === 'mine') { filter = 'mine'; location.hash = ''; updateTabs(); renderList(); }
  if (action === 'logout' && !busy) { busy = true; try { const { error } = await db.auth.signOut(); if (error) throw error; user = null; trees = []; ++routeVersion; renderAccount(); renderList(); toast('You’re logged out.'); } catch (error) { toast(errorMessage(error)); } finally { busy = false; } }
});
function updateTabs() { document.querySelectorAll('[data-filter]').forEach((button) => { button.classList.toggle('active', button.dataset.filter === filter); button.setAttribute('aria-pressed', String(button.dataset.filter === filter)); }); }
document.querySelectorAll('[data-filter]').forEach((button) => button.onclick = () => { if (button.dataset.filter === 'mine' && !authReady()) return; filter = button.dataset.filter; location.hash = ''; updateTabs(); renderList(); });
$('#search').addEventListener('input', () => { if (location.hash.startsWith('#tree/')) location.hash = ''; renderList(); });
$('#close-modal').onclick = () => modal.close();
modal.addEventListener('click', (event) => { if (event.target === modal) { const r = modal.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) modal.close(); } });
window.addEventListener('hashchange', () => { if (location.hash === '#reset-password' && user) passwordModal(); else route(); });
renderList();
async function init() {
  const config = window.WISHTREE_CONFIG;
  if (!config?.supabaseUrl || !config?.supabaseKey) return;
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    db = createClient(config.supabaseUrl, config.supabaseKey);
    db.auth.onAuthStateChange((event, session) => {
      user = session?.user || null; renderAccount();
      if (event === 'PASSWORD_RECOVERY') { setTimeout(passwordModal, 0); return; }
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(loadTrees, 0);
    });
    const { data, error } = await db.auth.getSession(); if (error) throw error;
    user = data.session?.user || null; renderAccount();
    await loadTrees();
    if (location.hash === '#reset-password' && user) passwordModal();
  } catch { toast('We couldn’t connect just now. Please refresh to try again.'); }
}
init();
