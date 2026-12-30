// Tiny client for the creature log database functions. No library needed.
const LogAPI = (() => {
  const SESSION = 'blackfish-session';
  async function rpc(fn, args) {
    const r = await fetch(`${CREATURE_LOG_DB.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: CREATURE_LOG_DB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(`Server error ${r.status}`);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; } };
  const setSession = (s) => { try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION); } catch (e) {} };
  return {
    nameFree: (adj, ani) => rpc('name_free', { p_adj: adj, p_ani: ani }),
    signUp: (adj, ani) => rpc('sign_up', { p_adj: adj, p_ani: ani }),
    signIn: (adj, ani, pw) => rpc('sign_in', { p_adj: adj, p_ani: ani, p_password: pw }),
    myLog: (token) => rpc('my_log', { p_token: token }),
    unlock: (token, code) => rpc('unlock', { p_token: token, p_code: code }),
    signOut: (token) => rpc('sign_out', { p_token: token }),
    deleteAccount: (token) => rpc('delete_account', { p_token: token }),
    getSession, setSession,
  };
})();
