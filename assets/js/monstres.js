(function () {
'use strict';

const COLOR_BY_CREATURE_TYPE = {
  'aberration': '#7a4fc4', 'bête': '#2e9e5b', 'céleste': '#c99a06', 'artificiel': '#5d6b7a', 'dragon': '#c8402f', 'élémentaire': '#d8791a', 'fée': '#12968f',
  'fiélon': '#8b1e3f', 'géant': '#8e5a2b', 'humanoïde': '#2f6fd0', 'créature monstrueuse': '#9c3d8f', 'vase': '#6b8e23', 'plante': '#3c7d3c', 'mort-vivant': '#4a4a4a', 'nuée': '#6d6875'
};
const DEFAULT_CREATURE_COLOR = '#2a3170';
const ABILITY_LABELS = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'];
const ABILITY_KEYS = ['for', 'dex', 'con', 'int', 'sag', 'cha'];
const FRACTIONAL_CHALLENGE_LABELS = { 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' };
const COMBAT_QUEUE_STORAGE_KEY = 'dnd_combat_ajout_v1';
const GAME_MASTER_NAME = 'mj';
const XP_BUDGET_BY_LEVEL = [null, [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
  [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function normalize(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’‘`´]/g, "'").trim();
}

function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

function signed(number) {
  return (number >= 0 ? '+' : '−') + Math.abs(number);
}

function baseCreatureType(monster) {
  return monster.typ.indexOf('nuée') === 0 ? 'nuée' : monster.typ.replace(/ \(.*$/, '');
}

function creatureColor(monster) {
  return COLOR_BY_CREATURE_TYPE[baseCreatureType(monster)] || DEFAULT_CREATURE_COLOR;
}

function experiencePoints(monster) {
  return parseInt(String(monster.px).split(',')[0].replace(/[^\d]/g, ''), 10) || 0;
}

function challengeLabel(challenge) {
  return FRACTIONAL_CHALLENGE_LABELS[challenge] || String(challenge);
}

function parseHitPoints(monster) {
  const text = String(monster.pv).replace(/[  ]/g, ' ');
  const match = /^(\d+) \((\d+)d(\d+)(?: ([+−-]) (\d+))?\)/.exec(text);
  if (!match) return { moy: parseInt(text, 10) || 1, n: 0, d: 0, b: 0 };
  const [, average, diceCount, dieSize, bonusSign, bonusValue] = match;
  const bonus = bonusSign ? (bonusSign === '+' ? 1 : -1) * bonusValue : 0;
  return { moy: +average, n: +diceCount, d: +dieSize, b: bonus };
}

function randomBelow(limit) {
  const randomValues = new Uint32Array(1);
  crypto.getRandomValues(randomValues);
  return Math.floor(randomValues[0] / 4294967296 * limit);
}

function rollHitPoints(monster) {
  const hitPoints = parseHitPoints(monster);
  if (!hitPoints.n) return hitPoints.moy;
  let total = hitPoints.b;
  for (let die = 0; die < hitPoints.n; die++) total += 1 + randomBelow(hitPoints.d);
  return Math.max(1, total);
}

function armorClass(monster) {
  return parseInt(monster.ca, 10) || 10;
}

function dexterityModifier(monster) {
  return abilityModifier(monster.car[1]);
}

function initiativeBonus(monster) {
  return typeof monster.init === 'number' ? monster.init : dexterityModifier(monster);
}

function actionSectionHtml(title, actions, introduction) {
  if (!actions || !actions.length) return '';
  const intro = introduction ? '<p class="intro">' + escapeHtml(introduction) + '</p>' : '';
  const paragraphs = actions.map(action => '<p><b><i>' + escapeHtml(action.n) + '.</i></b> ' + escapeHtml(action.d).replace(/\n/g, '<br>') + '</p>').join('');
  return '<div class="sec"><h4>' + title + '</h4>' + intro + paragraphs + '</div>';
}

function statLine(label, value) {
  return value ? '<div><b>' + label + '</b> ' + escapeHtml(value) + '</div>' : '';
}

function statBlockHeaderHtml(monster) {
  const type = monster.typ[0].toUpperCase() + monster.typ.slice(1);
  return '<header><div class="ti"><h3>' + escapeHtml(monster.n) + '</h3><div class="sub">' + escapeHtml(type) + ' de taille ' + escapeHtml(monster.tail.toLowerCase()) + ', ' + escapeHtml(monster.al) + ' · ' + escapeHtml(monster.en) + '</div></div></header>';
}

function statBlockMetaHtml(monster) {
  const initiative = initiativeBonus(monster);
  const experience = String(monster.px).replace(/^([\d\s  ]+)/, '$1 PX');
  return '<dl class="meta"><div><dt>Classe d’armure</dt><dd>' + escapeHtml(monster.ca) + '</dd></div><div><dt>Points de vie</dt><dd>' + escapeHtml(monster.pv) + '</dd></div>'
    + '<div><dt>Vitesse</dt><dd>' + escapeHtml(monster.vit) + '</dd></div><div><dt>Initiative</dt><dd>' + signed(initiative) + ' (' + (10 + initiative) + ')</dd></div>'
    + '<div><dt>Facteur de puissance</dt><dd>' + escapeHtml(monster.fp) + ' · ' + escapeHtml(experience) + ' · BM ' + escapeHtml(monster.bm) + '</dd></div></dl>';
}

function abilityScoresHtml(monster) {
  return '<div class="ab6">' + monster.car.map((score, index) => '<div><b>' + ABILITY_LABELS[index] + '</b><span>' + score + ' (' + signed(abilityModifier(score)) + ')</span></div>').join('') + '</div>';
}

function statLinesHtml(monster) {
  return '<div class="lines">' + statLine('Jets de sauvegarde', monster.sauv) + statLine('Compétences', monster.comp) + statLine('Vulnérabilités', monster.vuln)
    + statLine('Résistances', monster.res) + statLine('Immunités aux dégâts', monster.imm) + statLine('Immunités aux états', monster.cimm)
    + statLine('Équipement', monster.equip) + statLine('Sens', monster.sens) + statLine('Langues', monster.langues) + '</div>';
}

function statBlockHtml(monster) {
  const source = monster.v === '2014' ? 'SRD 5.1 (règles 2014)' : 'SRD 5.2 (règles 2024)';
  return '<article class="sp" style="--c:' + creatureColor(monster) + '">' + statBlockHeaderHtml(monster)
    + '<div class="body">' + statBlockMetaHtml(monster) + abilityScoresHtml(monster) + statLinesHtml(monster)
    + actionSectionHtml('Traits', monster.traits) + actionSectionHtml('Actions', monster.actions) + actionSectionHtml('Actions bonus', monster.bonus)
    + actionSectionHtml('Réactions', monster.reac) + actionSectionHtml('Actions légendaires', monster.leg, monster.legi)
    + '<div class="srcn">Source : ' + source + ', Wizards of the Coast, licence CC BY 4.0.</div></div></article>';
}

let bestiary = null;
const monstersByName = {};

function indexBestiary(monsters) {
  bestiary = monsters;
  monsters.forEach((monster, index) => {
    monster.i = index;
    monster.idx = normalize(monster.n + ' ' + monster.en + ' ' + monster.typ);
    monstersByName[monster.n] = monster;
  });
  return monsters;
}

function loadBestiary() {
  if (bestiary) return Promise.resolve(bestiary);
  return fetch('assets/json/vf/bestiaire.json?v=20261019a')
    .then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(indexBestiary);
}

function withInitiativeBonusFromOldFormat(member) {
  if (typeof member.init === 'number' && member.binit == null && member.dex == null) member.binit = member.init;
  delete member.init;
  return member;
}

function partyMembers() {
  return Campagnes.players().filter(member => member && typeof member === 'object').map(withInitiativeBonusFromOldFormat);
}

function saveParty(members) {
  Campagnes.setPlayers(members);
  return true;
}

function isGameMasterName(name) {
  return String(name).trim().toLowerCase() === GAME_MASTER_NAME;
}

const numberOrNull = value => typeof value === 'number' && !isNaN(value) ? value : null;

function memberAbilityScores(member) {
  const scores = {};
  ABILITY_KEYS.forEach(ability => { if (numberOrNull(member[ability]) != null) scores[ability] = member[ability]; });
  return scores;
}

function memberInitiative(member, scores) {
  return (scores.dex ? abilityModifier(scores.dex) : 0) + (member.binit || 0);
}

function memberPassivePerception(member, scores) {
  if (numberOrNull(member.pp) != null) return member.pp;
  return scores.sag ? 10 + abilityModifier(scores.sag) : null;
}

function playerFromPartyMember(member, name) {
  const maxHitPoints = numberOrNull(member.pvmax) || 0;
  const scores = memberAbilityScores(member);
  return {
    id: member.id, nom: name, cl: member.cl || '', car: scores, niveau: Math.min(20, Math.max(1, numberOrNull(member.niveau) || 1)),
    pvmax: maxHitPoints, pv: maxHitPoints, init: memberInitiative(member, scores), ca: numberOrNull(member.ca),
    pp: memberPassivePerception(member, scores), mj: true
  };
}

function players() {
  return partyMembers().filter(member => String(member.nom || '').trim()).map(member => playerFromPartyMember(member, String(member.nom).trim()));
}

function activeCharacterIsGameMaster() {
  const character = window.Persos && Persos.current();
  return !!character && isGameMasterName(character.nom);
}

function sendToCombatTracker(monsters) {
  try {
    const queue = JSON.parse(localStorage.getItem(COMBAT_QUEUE_STORAGE_KEY) || '[]');
    localStorage.setItem(COMBAT_QUEUE_STORAGE_KEY, JSON.stringify(queue.concat(monsters)));
    return true;
  } catch (error) {
    return false;
  }
}

function receiveForCombatTracker() {
  try {
    const queue = JSON.parse(localStorage.getItem(COMBAT_QUEUE_STORAGE_KEY) || '[]');
    localStorage.removeItem(COMBAT_QUEUE_STORAGE_KEY);
    return Array.isArray(queue) ? queue : [];
  } catch (error) {
    return [];
  }
}

window.Monstres = {
  load: loadBestiary, get: name => monstersByName[name], all: () => bestiary || [], block: statBlockHtml,
  esc: escapeHtml, norm: normalize, col: creatureColor, tbase: baseCreatureType, xp: experiencePoints, fpl: challengeLabel,
  pv: parseHitPoints, rollPV: rollHitPoints, ca: armorClass, dex: dexterityModifier, init: initiativeBonus, rnd: randomBelow,
  joueurs: players, CAR: ABILITY_KEYS, cmod: abilityModifier, groupe: partyMembers, setGroupe: saveParty,
  estMJ: activeCharacterIsGameMaster, BUDGET: XP_BUDGET_BY_LEVEL, envoyer: sendToCombatTracker, recevoir: receiveForCombatTracker
};
})();
