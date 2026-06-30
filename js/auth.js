var EffotbaleAuth = (function () {
  'use strict';

  var AUTH_KEY = 'effotbale_admin_session';
  var CRED_KEY = 'effotbale_admin_credentials';
  var DEFAULT_USER = 'admin';
  var DEFAULT_PASS = '2007';
  var SESSION_DURATION = 24 * 60 * 60 * 1000;

  function hashCode(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + c;
      hash = hash & hash;
    }
    return 'h_' + Math.abs(hash).toString(36) + '_' + str.length;
  }

  function initCredentials() {
    var creds = { username: DEFAULT_USER, passwordHash: hashCode(DEFAULT_PASS) };
    localStorage.setItem(CRED_KEY, JSON.stringify(creds));
    return creds;
  }

  function login(password) {
    var creds = initCredentials();
    if (hashCode(password) === creds.passwordHash) {
      var session = {
        username: 'admin',
        token: 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 12),
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_DURATION
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      return true;
    }
    return false;
  }

  function logout() {
    localStorage.removeItem(AUTH_KEY);
    try { document.dispatchEvent(new CustomEvent('effotbaleAuthChange', { detail: { authenticated: false } })); }
    catch (e) {}
  }

  function isAuthenticated() {
    try {
      var s = JSON.parse(localStorage.getItem(AUTH_KEY));
      if (!s) return false;
      if (Date.now() > s.expiresAt) {
        localStorage.removeItem(AUTH_KEY);
        return false;
      }
      return true;
    } catch (e) { return false; }
  }

  function getSession() {
    try {
      var s = JSON.parse(localStorage.getItem(AUTH_KEY));
      if (!s || Date.now() > s.expiresAt) { localStorage.removeItem(AUTH_KEY); return null; }
      return s;
    } catch (e) { return null; }
  }

  function requireAuth(redirectUrl) {
    if (!isAuthenticated()) {
      var dest = redirectUrl || window.location.pathname.split('/').pop() || 'admin.html';
      window.location.href = 'admin.html?login=1&redirect=' + encodeURIComponent(dest);
    }
  }

  function getUsername() {
    var s = getSession();
    return s ? s.username : null;
  }

  initCredentials();

  return {
    login: login,
    logout: logout,
    isAuthenticated: isAuthenticated,
    getSession: getSession,
    requireAuth: requireAuth,
    getUsername: getUsername
  };
})();
