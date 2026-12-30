// Account page: sign out, or delete the account.
(async () => {
  const $ = (id) => document.getElementById(id);
  const session = LogAPI.getSession();
  if (!session || !session.token) { $('out').hidden = false; return; }
  let r;
  try { r = await LogAPI.myLog(session.token); } catch (e) { $('out').hidden = false; $('out').querySelector('h2').textContent = "Can't reach the creature log right now"; return; }
  if (r.status !== 'ok') { LogAPI.setSession(null); $('out').hidden = false; return; }
  $('who').textContent = `${r.adj} ${r.ani}`;
  $('main').hidden = false;

  $('signout').onclick = async () => {
    try { await LogAPI.signOut(session.token); } catch (e) {}
    LogAPI.setSession(null); location.href = './';
  };

  const ask = (on) => { $('delask').hidden = !on; $('del').hidden = on; (on ? $('delno') : $('del')).focus(); };
  $('del').onclick = () => { $('delmsg').textContent = ''; ask(true); };
  $('delno').onclick = () => ask(false);
  $('delyes').onclick = async () => {
    const b = $('delyes'); b.disabled = true; let r = null;
    try { r = await LogAPI.deleteAccount(session.token); } catch (e) { /* shown below */ }
    b.disabled = false;
    if (!r) { $('delmsg').className = 'msg bad'; $('delmsg').textContent = "That didn't work, so your account is still here. Try again in a minute."; return; }
    LogAPI.setSession(null);
    if (r.status === 'signed_out') { location.reload(); return; }
    $('main').hidden = true; $('gone').hidden = false; $('gone-h').focus();
  };
})();
