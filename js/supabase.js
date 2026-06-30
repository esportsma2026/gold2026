/* ============================================================
 * Supabase Client — Vanilla JS
 * ============================================================
 * 1. Include this script BEFORE db.js in your HTML files:
 *    <script src="https://unpkg.com/@supabase/supabase-js@2"></script>
 *    <script src="js/supabase.js"></script>
 *
 * 2. Replace the values below with your Supabase project URL and anon key.
 *    These are safe to expose in client code because RLS protects your tables.
 * ============================================================ */

var SUPABASE_CONFIG = {
  url: 'https://YOUR_PROJECT.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
};

/* Create the Supabase client instance */
var supabase = window.supabase
  ? supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey)
  : null;

/* ============================================================
 * EffotbaleSupabase — Data Access Layer
 * ============================================================
 * Replace EffotbaleDB calls with this module gradually.
 * All functions return Promises — use .then() or async/await.
 * ============================================================ */
var EffotbaleSupabase = (function () {
  'use strict';

  /* ---------- Helper: wrap in try/catch ---------- */
  function handleError(err, context) {
    console.error('[Supabase] ' + context, err);
    return { error: err.message || err, data: null };
  }

  /* ==========================================================
   * 1. TEAMS (read-only for public)
   * ========================================================== */
  async function getTeams() {
    try {
      var { data, error } = await supabase
        .from('teams')
        .select('*')
        .order('name');
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'getTeams');
    }
  }

  /* ==========================================================
   * 2. DRAW (group_teams joined with teams and groups)
   * ========================================================== */
  async function getDraw() {
    try {
      var { data, error } = await supabase
        .from('group_teams')
        .select(`
          *,
          group:groups(id, name, name_ar, sort_order),
          team:teams(id, name, name_ar, flag_url)
        `)
        .order('position');
      if (error) throw error;

      /* Transform into the same shape as the old localStorage draw: { A: [...], B: [...] } */
      var draw = {};
      (data || []).forEach(function (row) {
        var groupId = row.group_id;
        if (!draw[groupId]) draw[groupId] = [];
        draw[groupId].push({
          id: row.team.id,
          name: row.team.name,
          nameAr: row.team.name_ar,
          flag: row.team.flag_url
        });
      });
      return { data: draw, error: null };
    } catch (err) {
      return handleError(err, 'getDraw');
    }
  }

  /* ==========================================================
   * 3. GROUP MATCHES
   * ========================================================== */
  async function getGroupMatches() {
    try {
      var { data, error } = await supabase
        .from('group_matches')
        .select('*')
        .order('id');
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'getGroupMatches');
    }
  }

  async function updateMatchScore(matchId, scoreA, scoreB) {
    try {
      var status = (scoreA !== null && scoreB !== null) ? 'finished' : 'upcoming';
      var { data, error } = await supabase
        .from('group_matches')
        .update({ score_a: scoreA, score_b: scoreB, status: status })
        .eq('id', matchId)
        .select();
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'updateMatchScore(' + matchId + ')');
    }
  }

  async function updateBatchMatchScores(updates) {
    /* updates = [{ id, scoreA, scoreB }, ...] */
    try {
      var results = [];
      for (var i = 0; i < updates.length; i++) {
        var u = updates[i];
        var status = (u.scoreA !== null && u.scoreB !== null) ? 'finished' : 'upcoming';
        var { data, error } = await supabase
          .from('group_matches')
          .update({ score_a: u.scoreA, score_b: u.scoreB, status: status })
          .eq('id', u.id)
          .select();
        if (error) throw error;
        if (data && data.length > 0) results.push(data[0]);
      }
      return { data: results, error: null };
    } catch (err) {
      return handleError(err, 'updateBatchMatchScores');
    }
  }

  /* ==========================================================
   * 4. STANDINGS (computed — use a database view or compute client-side)
   * ========================================================== */
  /* Option A: Client-side (same logic as current EffotbaleDB.computeStandings)
   * Option B: Create a PostgreSQL view. For now, we keep the client-side approach. */

  /* ==========================================================
   * 5. KNOCKOUT MATCHES
   * ========================================================== */
  async function getKnockoutMatches() {
    try {
      var { data, error } = await supabase
        .from('knockout_matches')
        .select('*')
        .order('match_index');
      if (error) throw error;

      /* Group by round_id — same shape as old knockoutData: { r32: [...], r16: [...] } */
      var ko = {};
      (data || []).forEach(function (m) {
        if (!ko[m.round_id]) ko[m.round_id] = [];
        ko[m.round_id].push(m);
      });
      return { data: ko, error: null };
    } catch (err) {
      return handleError(err, 'getKnockoutMatches');
    }
  }

  async function updateKnockoutMatchScore(matchId, scoreA, scoreB) {
    try {
      var status = (scoreA !== null && scoreB !== null) ? 'finished' : 'upcoming';
      var { data, error } = await supabase
        .from('knockout_matches')
        .update({ score_a: scoreA, score_b: scoreB, status: status })
        .eq('id', matchId)
        .select();
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'updateKnockoutMatchScore(' + matchId + ')');
    }
  }

  /* ==========================================================
   * 6. AUTHENTICATION (custom — uses admin_users + admin_sessions)
   * ========================================================== */
  async function adminLogin(password) {
    try {
      /* 1. Fetch admin user (only one for this app) */
      var { data: users, error: userErr } = await supabase
        .from('admin_users')
        .select('*')
        .limit(1);
      if (userErr) throw userErr;
      if (!users || users.length === 0) return { error: 'No admin account found', data: null };

      var user = users[0];

      /* 2. Verify password using the same custom hash algorithm as auth.js */
      function hashCode(str) {
        var hash = 0;
        for (var i = 0; i < str.length; i++) {
          var c = str.charCodeAt(i);
          hash = ((hash << 5) - hash) + c;
          hash = hash & hash;
        }
        return 'h_' + Math.abs(hash).toString(36) + '_' + str.length;
      }

      if (hashCode(password) !== user.password_hash) {
        return { error: 'Invalid password', data: null };
      }

      /* 3. Create session */
      var now = new Date();
      var expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      var token = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 12);

      var { data: session, error: sessErr } = await supabase
        .from('admin_sessions')
        .insert({
          user_id: user.id,
          token: token,
          expires_at: expires.toISOString()
        })
        .select()
        .single();
      if (sessErr) throw sessErr;

      /* 4. Store session in localStorage (same as before, to keep existing auth flow) */
      localStorage.setItem('effotbale_admin_session', JSON.stringify({
        username: user.username,
        token: token,
        createdAt: now.getTime(),
        expiresAt: expires.getTime()
      }));

      return { data: session, error: null };
    } catch (err) {
      return handleError(err, 'adminLogin');
    }
  }

  async function adminLogout() {
    try {
      var session = JSON.parse(localStorage.getItem('effotbale_admin_session') || '{}');
      if (session.token) {
        await supabase
          .from('admin_sessions')
          .delete()
          .eq('token', session.token);
      }
      localStorage.removeItem('effotbale_admin_session');
      return { error: null };
    } catch (err) {
      return handleError(err, 'adminLogout');
    }
  }

  /* ==========================================================
   * 7. PLAYER MESSAGES
   * ========================================================== */
  async function addPlayerMessage(playerNum, message) {
    try {
      var { data, error } = await supabase
        .from('player_messages')
        .insert({ player_number: playerNum, message: message })
        .select();
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'addPlayerMessage');
    }
  }

  async function getPlayerMessages() {
    try {
      var { data, error } = await supabase
        .from('player_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { data, error: null };
    } catch (err) {
      return handleError(err, 'getPlayerMessages');
    }
  }

  async function clearPlayerMessages() {
    try {
      var { error } = await supabase
        .from('player_messages')
        .delete()
        .neq('id', 0); /* delete all */
      if (error) throw error;
      return { error: null };
    } catch (err) {
      return handleError(err, 'clearPlayerMessages');
    }
  }

  /* ==========================================================
   * 8. LOCKED MATCHES
   * ========================================================== */
  async function getLockedMatches() {
    try {
      var { data, error } = await supabase
        .from('locked_matches')
        .select('match_id');
      if (error) throw error;
      return { data: (data || []).map(function (r) { return r.match_id; }), error: null };
    } catch (err) {
      return handleError(err, 'getLockedMatches');
    }
  }

  async function toggleLockMatch(matchId) {
    try {
      /* Check if already locked */
      var { data: existing, error: checkErr } = await supabase
        .from('locked_matches')
        .select('id')
        .eq('match_id', matchId)
        .maybeSingle();
      if (checkErr) throw checkErr;

      if (existing) {
        /* Unlock */
        await supabase.from('locked_matches').delete().eq('match_id', matchId);
      } else {
        /* Lock */
        await supabase.from('locked_matches').insert({ match_id: matchId });
      }
      return { error: null };
    } catch (err) {
      return handleError(err, 'toggleLockMatch');
    }
  }

  /* ==========================================================
   * 9. MATCH REPORTS
   * ========================================================== */
  async function reportMatch(matchId) {
    try {
      var { error } = await supabase
        .from('match_reports')
        .insert({ match_id: matchId });
      if (error) throw error;
      return { error: null };
    } catch (err) {
      return handleError(err, 'reportMatch');
    }
  }

  async function getReportCounts() {
    try {
      var { data, error } = await supabase
        .from('match_reports')
        .select('match_id, count:match_id');
      if (error) throw error;
      var counts = {};
      (data || []).forEach(function (r) {
        /* count is returned as a string by Supabase with count(*) */
        counts[r.match_id] = (counts[r.match_id] || 0) + 1;
      });
      return { data: counts, error: null };
    } catch (err) {
      return handleError(err, 'getReportCounts');
    }
  }

  /* ==========================================================
   * Public API
   * ========================================================== */
  return {
    getTeams: getTeams,
    getDraw: getDraw,
    getGroupMatches: getGroupMatches,
    updateMatchScore: updateMatchScore,
    updateBatchMatchScores: updateBatchMatchScores,
    getKnockoutMatches: getKnockoutMatches,
    updateKnockoutMatchScore: updateKnockoutMatchScore,
    adminLogin: adminLogin,
    adminLogout: adminLogout,
    addPlayerMessage: addPlayerMessage,
    getPlayerMessages: getPlayerMessages,
    clearPlayerMessages: clearPlayerMessages,
    getLockedMatches: getLockedMatches,
    toggleLockMatch: toggleLockMatch,
    reportMatch: reportMatch,
    getReportCounts: getReportCounts
  };
})();
