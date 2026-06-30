/* ============================================================
 * Seed Script: Upload existing localStorage data to Supabase
 * ============================================================
 * HOW TO USE:
 *   1. Open your site in a browser
 *   2. Open DevTools Console (F12)
 *   3. Paste this whole file and press Enter
 *   4. It will upload teams, draw, matches, etc. to Supabase
 * ============================================================ */

(async function seedToSupabase() {
  console.log('🚀 Starting Supabase seed...');

  /* ------------------------------ 1. Teams ------------------------------ */
  var teams = EffotbaleDraw.COUNTRIES;
  var teamRows = teams.map(function (t) {
    return { id: t.id, name: t.name, name_ar: t.nameAr, flag_url: t.flag };
  });

  var { error: teamErr } = await supabase
    .from('teams')
    .upsert(teamRows, { onConflict: 'id' });
  if (teamErr) { console.error('❌ teams:', teamErr); return; }
  console.log('✅ teams — ' + teamRows.length + ' upserted');

  /* ------------------------------ 2. Draw (group_teams) ------------------------------ */
  var draw = EffotbaleDB.getDraw();
  if (!draw) { console.error('❌ No draw found in localStorage. Run a draw first.'); return; }

  var groupKeys = Object.keys(draw).sort();
  var gtRows = [];
  groupKeys.forEach(function (g) {
    var groupTeams = draw[g] || [];
    groupTeams.forEach(function (t, pos) {
      gtRows.push({
        group_id: g,
        team_id: t.id,
        position: pos + 1
      });
    });
  });

  var { error: gtErr } = await supabase
    .from('group_teams')
    .upsert(gtRows, { onConflict: 'group_id,team_id' });
  if (gtErr) { console.error('❌ group_teams:', gtErr); return; }
  console.log('✅ group_teams — ' + gtRows.length + ' upserted');

  /* ------------------------------ 3. Group Matches ------------------------------ */
  var matches = EffotbaleDB.getMatchResults();
  if (matches.length > 0) {
    var mRows = matches.map(function (m) {
      return {
        id: m.id,
        group_id: m.group,
        team_a_id: m.teamA,
        team_b_id: m.teamB,
        score_a: m.scoreA,
        score_b: m.scoreB,
        status: m.status
      };
    });

    var { error: mErr } = await supabase
      .from('group_matches')
      .upsert(mRows, { onConflict: 'id' });
    if (mErr) { console.error('❌ group_matches:', mErr); return; }
    console.log('✅ group_matches — ' + mRows.length + ' upserted');
  } else {
    console.log('⏭️ group_matches — none to seed');
  }

  /* ------------------------------ 4. Knockout Matches ------------------------------ */
  var ko = EffotbaleDB.getKnockoutData();
  if (ko) {
    var roundKeys = ['r32', 'r16', 'qf', 'sf', 'final'];
    var koRows = [];
    roundKeys.forEach(function (rk) {
      var legs = ko[rk] || [];
      legs.forEach(function (leg) {
        koRows.push({
          id: leg.id,
          parent_match_id: leg.parentId || leg.id,
          round_id: leg.round || rk,
          match_index: leg.matchIndex,
          leg: leg.leg || 1,
          leg_label: leg.legLabel || (leg.leg === 2 ? 'Retour' : 'Allez'),
          team_a_id: leg.teamA,
          team_b_id: leg.teamB,
          score_a: leg.scoreA,
          score_b: leg.scoreB,
          status: leg.status
        });
      });
    });

    if (koRows.length > 0) {
      var { error: koErr } = await supabase
        .from('knockout_matches')
        .upsert(koRows, { onConflict: 'id' });
      if (koErr) { console.error('❌ knockout_matches:', koErr); return; }
      console.log('✅ knockout_matches — ' + koRows.length + ' upserted');
    } else {
      console.log('⏭️ knockout_matches — none to seed');
    }
  } else {
    console.log('⏭️ knockout_matches — none to seed');
  }

  /* ------------------------------ 5. Locked Matches ------------------------------ */
  var locked = EffotbaleDB.getLockedMatches();
  if (locked.length > 0) {
    var lockRows = locked.map(function (id) {
      return { match_id: id };
    });
    var { error: lErr } = await supabase
      .from('locked_matches')
      .upsert(lockRows, { onConflict: 'match_id' });
    if (lErr) { console.error('❌ locked_matches:', lErr); return; }
    console.log('✅ locked_matches — ' + lockRows.length + ' upserted');
  } else {
    console.log('⏭️ locked_matches — none to seed');
  }

  /* ------------------------------ 6. Messages ------------------------------ */
  var messages = EffotbaleDB.getPlayerMessages();
  if (messages.length > 0) {
    var msgRows = messages.map(function (msg) {
      return {
        player_number: msg.playerNum,
        message: msg.message
      };
    });
    var { error: msgErr } = await supabase
      .from('player_messages')
      .insert(msgRows);
    if (msgErr) { console.error('❌ player_messages:', msgErr); return; }
    console.log('✅ player_messages — ' + msgRows.length + ' inserted');
  } else {
    console.log('⏭️ player_messages — none to seed');
  }

  console.log('🎉 Supabase seed complete!');
})();
