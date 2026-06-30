var EffotbaleDraw = (function () {
  'use strict';

  var COUNTRIES = [
    { id: 'brazil', name: 'Brazil', nameFr: 'Brésil', flag: 'images/brazil.svg' },
    { id: 'portugal', name: 'Portugal', nameFr: 'Portugal', flag: 'images/portugal.svg' },
    { id: 'france', name: 'France', nameFr: 'France', flag: 'images/france.svg' },
    { id: 'morocco', name: 'Morocco', nameFr: 'Maroc', flag: 'images/morocco.svg' },
    { id: 'argentina', name: 'Argentina', nameFr: 'Argentine', flag: 'images/argentina.svg' },
    { id: 'spain', name: 'Spain', nameFr: 'Espagne', flag: 'images/spain.svg' },
    { id: 'netherlands', name: 'Netherlands', nameFr: 'Pays-Bas', flag: 'images/netherlands.svg' },
    { id: 'japan', name: 'Japan', nameFr: 'Japon', flag: 'images/japan.svg' },
    { id: 'germany', name: 'Germany', nameFr: 'Allemagne', flag: 'images/germany.svg' },
    { id: 'england', name: 'England', nameFr: 'Angleterre', flag: 'images/england.svg' },
    { id: 'croatia', name: 'Croatia', nameFr: 'Croatie', flag: 'images/croatia.svg' },
    { id: 'saudi-arabia', name: 'Saudi Arabia', nameFr: 'Arabie Saoudite', flag: 'images/saudi-arabia.svg' },
    { id: 'italy', name: 'Italy', nameFr: 'Italie', flag: 'images/italy.svg' },
    { id: 'belgium', name: 'Belgium', nameFr: 'Belgique', flag: 'images/belgium.svg' },
    { id: 'uruguay', name: 'Uruguay', nameFr: 'Uruguay', flag: 'images/uruguay.svg' },
    { id: 'south-korea', name: 'South Korea', nameFr: 'Corée du Sud', flag: 'images/south-korea.svg' }
  ];

  var STORAGE_KEY = 'effotbale_draw_result';
  var GROUPS = ['A', 'B', 'C', 'D'];

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function generateDraw() {
    var shuffled = shuffle(COUNTRIES);
    var result = {};
    for (var g = 0; g < GROUPS.length; g++) {
      var groupKey = GROUPS[g];
      result[groupKey] = [];
      for (var t = 0; t < 4; t++) {
        result[groupKey].push(shuffled[g * 4 + t]);
      }
    }
    return result;
  }

  function saveDraw(draw) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draw));
      return true;
    } catch (e) {
      console.error('Failed to save draw:', e);
      return false;
    }
  }

  function loadDraw() {
    try {
      var data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to load draw:', e);
      return null;
    }
  }

  function getOrCreateDraw() {
    var existing = loadDraw();
    if (existing) return existing;
    var draw = generateDraw();
    saveDraw(draw);
    return draw;
  }

  function resetDraw() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function renderDraw(draw, containerId, lang) {
    var container = document.getElementById(containerId);
    if (!container) return;

    lang = lang || 'en';
    container.innerHTML = '';

    var groupKeys = Object.keys(draw).sort();

    var grid = document.createElement('div');
    grid.className = 'draw-groups';

    groupKeys.forEach(function (key) {
      var teams = draw[key];
      var card = document.createElement('div');
      card.className = 'draw-group-card';

      var header = document.createElement('h3');
      header.className = 'draw-group-title';
      header.setAttribute('data-i18n', 'draw.groupLabel');
      header.textContent = 'Group ' + key;
      card.appendChild(header);

      var table = document.createElement('table');
      table.className = 'draw-group-table';

      var thead = document.createElement('thead');
      thead.innerHTML = '<tr><th></th><th data-i18n="draw.team">' + (lang === 'fr' ? 'Équipe' : 'Team') + '</th></tr>';
      table.appendChild(thead);

      var tbody = document.createElement('tbody');
      teams.forEach(function (team, idx) {
        var tr = document.createElement('tr');
        var name = lang === 'fr' ? team.nameFr : team.name;
        tr.innerHTML =
          '<td class="draw-flag-cell"><img src="' + team.flag + '" alt="' + name + '" class="draw-flag" loading="lazy"></td>' +
          '<td class="draw-team-name">' + name + '</td>';
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      card.appendChild(table);
      grid.appendChild(card);
    });

    container.appendChild(grid);

    var date = document.createElement('p');
    date.className = 'draw-date';
    var now = new Date();
    var dateStr = now.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    date.setAttribute('data-i18n', 'draw.dateSuffix');
    date.textContent = (lang === 'fr' ? 'Tirage effectué le ' : 'Draw conducted on ') + dateStr;
    container.appendChild(date);
  }

  function generateGroupMatches(draw) {
    var matches = [];
    var groupKeys = Object.keys(draw).sort();
    groupKeys.forEach(function (key) {
      var teams = draw[key];
      for (var i = 0; i < teams.length; i++) {
        for (var j = i + 1; j < teams.length; j++) {
          matches.push({
            group: key,
            stage: 'group',
            teamA: teams[i],
            teamB: teams[j],
            date: null,
            scoreA: null,
            scoreB: null,
            status: 'upcoming'
          });
        }
      }
    });
    return matches;
  }

  function generateBracketMatches(draw) {
    var groupKeys = Object.keys(draw).sort();
    var matches = [];

    var groupWinners = {};
    groupKeys.forEach(function (k) { groupWinners[k] = null; });
    var groupRunnersUp = {};
    groupKeys.forEach(function (k) { groupRunnersUp[k] = null; });

    var qfPairs = [
      ['A', 'B'],
      ['C', 'D'],
      ['B', 'A'],
      ['D', 'C']
    ];

    qfPairs.forEach(function (pair, idx) {
      matches.push({
        group: 'QF' + (idx + 1),
        stage: 'bracket',
        round: 'qf',
        teamA: { id: 'tbd', name: 'TBD', flag: '' },
        teamB: { id: 'tbd', name: 'TBD', flag: '' },
        date: null,
        scoreA: null,
        scoreB: null,
        status: 'upcoming',
        bracketLabel: 'Quarter Final ' + (idx + 1)
      });
    });

    matches.push({
      group: 'SF1', stage: 'bracket', round: 'sf',
      teamA: { id: 'tbd', name: 'TBD', flag: '' },
      teamB: { id: 'tbd', name: 'TBD', flag: '' },
      date: null, scoreA: null, scoreB: null, status: 'upcoming',
      bracketLabel: 'Semi Final 1'
    });
    matches.push({
      group: 'SF2', stage: 'bracket', round: 'sf',
      teamA: { id: 'tbd', name: 'TBD', flag: '' },
      teamB: { id: 'tbd', name: 'TBD', flag: '' },
      date: null, scoreA: null, scoreB: null, status: 'upcoming',
      bracketLabel: 'Semi Final 2'
    });
    matches.push({
      group: 'Final', stage: 'bracket', round: 'final',
      teamA: { id: 'tbd', name: 'TBD', flag: '' },
      teamB: { id: 'tbd', name: 'TBD', flag: '' },
      date: null, scoreA: null, scoreB: null, status: 'upcoming',
      bracketLabel: 'Final'
    });

    return matches;
  }

  function isDrawSaved() {
    return loadDraw() !== null;
  }

  return {
    COUNTRIES: COUNTRIES,
    generateDraw: generateDraw,
    saveDraw: saveDraw,
    loadDraw: loadDraw,
    getOrCreateDraw: getOrCreateDraw,
    resetDraw: resetDraw,
    renderDraw: renderDraw,
    generateGroupMatches: generateGroupMatches,
    generateBracketMatches: generateBracketMatches,
    isDrawSaved: isDrawSaved,
    GROUPS: GROUPS
  };
})();
