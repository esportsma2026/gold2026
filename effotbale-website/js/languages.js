var EffotbaleLang = (function () {
  'use strict';

  var translations = {
    en: {
      nav: { home: 'Home', tournament: 'Tournament', draw: 'Draw', matches: 'Matches', faq: 'FAQ', support: 'Support' },
      hero: { title1: 'Experience', title2: 'Effotbale', title3: 'The Ultimate Match', desc: 'Build your dream team, compete in global tournaments, and rise through the ranks. The pitch awaits your legend.', cta: 'View Tournaments' },
      stats: { players: 'Active Players', tournaments: 'Tournaments', rating: 'Player Rating' },
      features: { title: 'Why Play Effotbale?', subtitle: 'Experience football like never before with features designed for champions.' },
      cta: { title: 'Ready to Play?', desc: 'Join thousands of players in the eFootball-Cup tournament.' },
      tournament: { title: 'eFootball-Cup', subtitle: 'The premier mobile football tournament.' },
      groups: 'Group Stage',
      bracket: 'Bracket Stage',
      draw: { title: 'Tournament Draw', desc: 'The official draw for the eFootball-Cup tournament.', launch: 'Launch Draw', launched: 'Draw Complete!', saved: 'View the official tournament draw below.' },
      group: 'Group',
      matches: 'Matches',
      pts: 'Pts',
      team: 'Team',
      mp: 'MP',
      w: 'W',
      d: 'D',
      l: 'L',
      gf: 'GF',
      ga: 'GA',
      gd: 'GD',
      form: 'Form',
      groupMatches: 'Group Matches',
      bracketStage: 'Bracket Stage',
      match: { title: 'eFootball-Cup Matches', desc: 'All matches for the eFootball-Cup tournament.' },
      faq: { title: 'Frequently Asked Questions', desc: 'Quick answers to common questions about Effotbale.' },
      support: { title: 'Support Center', desc: 'We are here to help. Reach out or find answers in our community.' },
      footer: { rights: 'All rights reserved.', tagline: 'Made for the love of football.' }
    },
    fr: {
      nav: { home: 'Accueil', tournament: 'Tournoi', draw: 'Tirage', matches: 'Matchs', faq: 'FAQ', support: 'Aide' },
      hero: { title1: 'Vivez', title2: 'Effotbale', title3: 'Le Match Ultime', desc: 'Construisez votre équipe de rêve, compétitionnez dans des tournois mondiaux et gravissez le classement. Le terrain attend votre légende.', cta: 'Voir les Tournois' },
      stats: { players: 'Joueurs Actifs', tournaments: 'Tournois', rating: 'Note des Joueurs' },
      features: { title: 'Pourquoi Jouer à Effotbale?', subtitle: 'Vivez le football comme jamais avec des fonctionnalités conçues pour les champions.' },
      cta: { title: 'Prêt à Jouer?', desc: 'Rejoignez des milliers de joueurs dans le tournoi eFootball-Cup.' },
      tournament: { title: 'eFootball-Cup', subtitle: 'Le tournoi de football mobile par excellence.' },
      groups: 'Phase de Groupes',
      bracket: 'Phase Finale',
      draw: { title: 'Tirage au Sort', desc: "Le tirage officiel pour le tournoi eFootball-Cup.", launch: 'Lancer le Tirage', launched: 'Tirage Effectué!', saved: 'Consultez le tirage officiel du tournoi ci-dessous.' },
      group: 'Groupe',
      matches: 'Matchs',
      pts: 'Pts',
      team: 'Équipe',
      mp: 'MJ',
      w: 'G',
      d: 'N',
      l: 'P',
      gf: 'BP',
      ga: 'BC',
      gd: 'DB',
      form: 'Forme',
      groupMatches: 'Matchs de Groupe',
      bracketStage: 'Phase Finale',
      match: { title: 'Matchs eFootball-Cup', desc: 'Tous les matchs du tournoi eFootball-Cup.' },
      faq: { title: 'Questions Fréquentes', desc: 'Réponses rapides aux questions courantes sur Effotbale.' },
      support: { title: 'Centre d\'Aide', desc: 'Nous sommes là pour vous aider. Contactez-nous ou trouvez des réponses dans notre communauté.' },
      footer: { rights: 'Tous droits réservés.', tagline: 'Fait pour l\'amour du football.' }
    }
  };

  var currentLang = localStorage.getItem('effotbale_lang') || 'en';

  function t(section, key) {
    var val = translations[currentLang];
    var parts = (section || '').split('.');
    for (var i = 0; i < parts.length; i++) {
      if (val) val = val[parts[i]];
    }
    if (val && key !== undefined) val = val[key];
    return val !== undefined ? val : (section + (key ? '.' + key : ''));
  }

  function setLang(lang) {
    if (translations[lang]) {
      currentLang = lang;
      localStorage.setItem('effotbale_lang', lang);
      document.querySelector('html').setAttribute('lang', lang === 'fr' ? 'fr' : 'en');
      translatePage();
    }
  }

  function getLang() {
    return currentLang;
  }

  function translatePage() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var parts = key.split('.');
      var val = translations[currentLang];
      for (var i = 0; i < parts.length; i++) {
        if (val) val = val[parts[i]];
      }
      if (val !== undefined) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.setAttribute('placeholder', val);
        } else {
          el.textContent = val;
        }
      }
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      var parts = key.split('.');
      var val = translations[currentLang];
      for (var i = 0; i < parts.length; i++) {
        if (val) val = val[parts[i]];
      }
      if (val !== undefined) el.innerHTML = val;
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-title');
      var parts = key.split('.');
      var val = translations[currentLang];
      for (var i = 0; i < parts.length; i++) {
        if (val) val = val[parts[i]];
      }
      if (val !== undefined) el.setAttribute('title', val);
    });
    var langBtn = document.getElementById('langToggle');
    if (langBtn) {
      langBtn.textContent = currentLang === 'en' ? 'FR' : 'EN';
    }
  }

  return {
    t: t,
    setLang: setLang,
    getLang: getLang,
    translatePage: translatePage,
    translations: translations
  };
})();
