(() => {
const ABILITY_KEYS = ['for', 'dex', 'con', 'int', 'sag', 'cha'];
const ABILITY_SHORT_NAMES = { for: 'For', dex: 'Dex', con: 'Con', int: 'Int', sag: 'Sag', cha: 'Cha' };
const ABILITY_INCREASE_LEVELS = [4, 8, 12, 16];
const ABILITY_CAP = 20;
const BACKGROUND_BONUSES = [2, 1];
const EXTRA_ATTACK_LEVELS = [5];
const SUBCLASS_LEVEL = 3;
const FULL_CASTER_SLOTS = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
const THIRD_CASTER_SLOTS = [[], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1]];
const THIRD_CASTER_PREPARED_SPELLS = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
const SUBCLASS_CASTERS = {
  Guerrier: { motif: /occulte/i, carac: 'int', liste: 'magicien', sortsMineurs: [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] },
  Roublard: { motif: /arcanique/i, carac: 'int', liste: 'magicien', sortsMineurs: [0, 0, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
  Moine: { motif: /mystique/i, carac: 'sag', sortsMineurs: [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] }
};
const PACT_SLOTS = [[1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]];
const MARTIAL_ARTS_DIE_BY_TIER = [[17, 12], [11, 10], [5, 8], [1, 6]];
const FIGHTER_ATTACKS_BY_LEVEL = [[20, 4], [11, 3], [5, 2], [1, 1]];

const ARMORS = {
  aucune: { nom: 'Sans armure', base: 10, dexMax: Infinity },
  cuir: { nom: 'Armure de cuir', base: 11, dexMax: Infinity },
  chemise: { nom: 'Chemise de mailles', base: 13, dexMax: 2 },
  ecailles: { nom: 'Armure d’écailles', base: 14, dexMax: 2 },
  cotte: { nom: 'Cotte de mailles', base: 16, dexMax: 0 }
};

const CLASSES = [
  { nom: 'Barbare', de: 12, priorites: ['for', 'con', 'dex', 'sag', 'cha', 'int'], sauvegardes: ['for', 'con'], armure: 'aucune', defenseSansArmure: 'con', arme: { nom: 'Hache à deux mains', de: '1d12', type: 'tranchants', carac: 'for' }, competences: ['Athlétisme', 'Intimidation', 'Perception', 'Survie', 'Nature', 'Dressage'], nbCompetences: 2, attaqueSupp: true },
  { nom: 'Barde', de: 8, priorites: ['cha', 'dex', 'con', 'sag', 'int', 'for'], sauvegardes: ['dex', 'cha'], armure: 'cuir', arme: { nom: 'Rapière', de: '1d8', type: 'perforants', carac: 'dex' }, competences: ['Acrobaties', 'Escamotage', 'Histoire', 'Intuition', 'Persuasion', 'Représentation', 'Supercherie', 'Perception'], nbCompetences: 3, magie: { carac: 'cha', table: 'complet' } },
  { nom: 'Clerc', de: 8, priorites: ['sag', 'con', 'for', 'dex', 'cha', 'int'], sauvegardes: ['sag', 'cha'], armure: 'chemise', bouclier: true, arme: { nom: 'Masse d’armes', de: '1d6', type: 'contondants', carac: 'for' }, competences: ['Histoire', 'Intuition', 'Médecine', 'Persuasion', 'Religion'], nbCompetences: 2, magie: { carac: 'sag', table: 'complet' } },
  { nom: 'Druide', de: 8, priorites: ['sag', 'con', 'dex', 'int', 'cha', 'for'], sauvegardes: ['int', 'sag'], armure: 'cuir', bouclier: true, arme: { nom: 'Fronde', de: '1d4', type: 'contondants', carac: 'dex' }, competences: ['Arcanes', 'Dressage', 'Intuition', 'Médecine', 'Nature', 'Perception', 'Religion', 'Survie'], nbCompetences: 2, magie: { carac: 'sag', table: 'complet' } },
  { nom: 'Ensorceleur', de: 6, priorites: ['cha', 'con', 'dex', 'sag', 'int', 'for'], sauvegardes: ['con', 'cha'], armure: 'aucune', arme: { nom: 'Dague', de: '1d4', type: 'perforants', carac: 'dex' }, competences: ['Arcanes', 'Intimidation', 'Intuition', 'Persuasion', 'Religion', 'Supercherie'], nbCompetences: 2, magie: { carac: 'cha', table: 'complet' } },
  { nom: 'Guerrier', de: 10, priorites: ['for', 'con', 'dex', 'sag', 'int', 'cha'], sauvegardes: ['for', 'con'], armure: 'cotte', bouclier: true, arme: { nom: 'Épée longue', de: '1d8', type: 'tranchants', carac: 'for' }, competences: ['Acrobaties', 'Athlétisme', 'Dressage', 'Histoire', 'Intimidation', 'Intuition', 'Perception', 'Persuasion', 'Survie'], nbCompetences: 2 },
  { nom: 'Magicien', de: 6, priorites: ['int', 'con', 'dex', 'sag', 'cha', 'for'], sauvegardes: ['int', 'sag'], armure: 'aucune', arme: { nom: 'Dague', de: '1d4', type: 'perforants', carac: 'dex' }, competences: ['Arcanes', 'Histoire', 'Intuition', 'Investigation', 'Médecine', 'Nature', 'Religion'], nbCompetences: 2, magie: { carac: 'int', table: 'complet' } },
  { nom: 'Moine', de: 8, priorites: ['dex', 'sag', 'con', 'for', 'int', 'cha'], sauvegardes: ['for', 'dex'], armure: 'aucune', defenseSansArmure: 'sag', arme: { nom: 'Arts martiaux', de: 'artsMartiaux', type: 'contondants', carac: 'dex' }, competences: ['Acrobaties', 'Athlétisme', 'Discrétion', 'Histoire', 'Intuition', 'Religion'], nbCompetences: 2, attaqueSupp: true },
  { nom: 'Occultiste', de: 8, priorites: ['cha', 'con', 'dex', 'sag', 'int', 'for'], sauvegardes: ['sag', 'cha'], armure: 'cuir', arme: { nom: 'Dague', de: '1d4', type: 'perforants', carac: 'dex' }, competences: ['Arcanes', 'Histoire', 'Intimidation', 'Investigation', 'Nature', 'Religion', 'Supercherie'], nbCompetences: 2, magie: { carac: 'cha', table: 'pacte' } },
  { nom: 'Paladin', de: 10, priorites: ['for', 'cha', 'con', 'sag', 'dex', 'int'], sauvegardes: ['sag', 'cha'], armure: 'cotte', bouclier: true, arme: { nom: 'Épée longue', de: '1d8', type: 'tranchants', carac: 'for' }, competences: ['Athlétisme', 'Intimidation', 'Intuition', 'Médecine', 'Persuasion', 'Religion'], nbCompetences: 2, attaqueSupp: true, magie: { carac: 'cha', table: 'demi' } },
  { nom: 'Rôdeur', de: 10, priorites: ['dex', 'sag', 'con', 'for', 'int', 'cha'], sauvegardes: ['for', 'dex'], armure: 'ecailles', arme: { nom: 'Arc long', de: '1d8', type: 'perforants', carac: 'dex' }, competences: ['Athlétisme', 'Discrétion', 'Dressage', 'Intuition', 'Investigation', 'Nature', 'Perception', 'Survie'], nbCompetences: 3, attaqueSupp: true, magie: { carac: 'sag', table: 'demi' } },
  { nom: 'Roublard', de: 8, priorites: ['dex', 'int', 'con', 'cha', 'sag', 'for'], sauvegardes: ['dex', 'int'], armure: 'cuir', arme: { nom: 'Rapière', de: '1d8', type: 'perforants', carac: 'dex' }, competences: ['Acrobaties', 'Athlétisme', 'Discrétion', 'Escamotage', 'Intimidation', 'Intuition', 'Investigation', 'Perception', 'Persuasion', 'Représentation', 'Supercherie'], nbCompetences: 4 }
];

const SKIPPED_FEATURE_NAMES = new Set(['Sous-classe', 'Don d\'amélioration de caractéristiques', 'Amélioration de caractéristiques', 'Faveur épique', 'Incantation']);
const FEATURE_GROUPS = [
  { type: 'reaction', titre: 'Réactions', motif: /réaction/i },
  { type: 'bonus', titre: 'Actions bonus', motif: /action bonus/i },
  { type: 'action', titre: 'Actions', motif: /\baction\b|\bMagie\b/i },
  { type: 'passif', titre: 'Capacités passives', motif: /./ }
];

const abilityModifier = score => Math.floor((score - 10) / 2);
const signed = value => (value >= 0 ? '+' : '') + value;
const proficiencyBonus = level => 2 + Math.floor((level - 1) / 4);

function rollDie(faces) {
  return 1 + cryptoRandomBelow(faces);
}

function rollAbilityScore() {
  const rolls = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)].sort((first, second) => second - first);
  return rolls[0] + rolls[1] + rolls[2];
}

function rolledScoresByPriority(priorities) {
  const scores = ABILITY_KEYS.map(rollAbilityScore).sort((first, second) => second - first);
  return Object.fromEntries(priorities.map((ability, rank) => [ability, scores[rank]]));
}

function raiseFirstAbilityBelowCap(scores, priorities, amount) {
  const ability = priorities.find(candidate => scores[candidate] < ABILITY_CAP);
  if (ability) scores[ability] = Math.min(ABILITY_CAP, scores[ability] + amount);
}

function prioritiesFor(characterClass, subclassCaster) {
  if (!subclassCaster) return characterClass.priorites;
  const others = characterClass.priorites.filter(ability => ability !== subclassCaster.carac);
  return [others[0], subclassCaster.carac, ...others.slice(1)];
}

function abilityScoresFor(priorities, level) {
  const scores = rolledScoresByPriority(priorities);
  BACKGROUND_BONUSES.forEach((bonus, rank) => { scores[priorities[rank]] = Math.min(ABILITY_CAP, scores[priorities[rank]] + bonus); });
  ABILITY_INCREASE_LEVELS.filter(increaseLevel => level >= increaseLevel).forEach(() => raiseFirstAbilityBelowCap(scores, priorities, 2));
  return scores;
}

function hitPointsFor(characterClass, level, constitutionModifier) {
  const averagePerLevel = characterClass.de / 2 + 1;
  const firstLevel = characterClass.de + constitutionModifier;
  return Math.max(level, firstLevel + (level - 1) * Math.max(1, averagePerLevel + constitutionModifier));
}

function armorClassFor(characterClass, modifiers) {
  const armor = ARMORS[characterClass.armure];
  const unarmoredBonus = characterClass.defenseSansArmure ? modifiers[characterClass.defenseSansArmure] : 0;
  const shieldBonus = characterClass.bouclier ? 2 : 0;
  const armorName = armor.nom + (characterClass.bouclier ? ' et bouclier' : '');
  return { valeur: armor.base + Math.min(armor.dexMax, modifiers.dex) + unarmoredBonus + shieldBonus, detail: armorName };
}

function valueForLevel(table, level) {
  return table.find(([minimumLevel]) => level >= minimumLevel)[1];
}

function weaponDamageDie(weapon, level) {
  return weapon.de === 'artsMartiaux' ? '1d' + valueForLevel(MARTIAL_ARTS_DIE_BY_TIER, level) : weapon.de;
}

function attacksPerTurn(characterClass, level) {
  if (characterClass.nom === 'Guerrier') return valueForLevel(FIGHTER_ATTACKS_BY_LEVEL, level);
  return characterClass.attaqueSupp && EXTRA_ATTACK_LEVELS.some(extraLevel => level >= extraLevel) ? 2 : 1;
}

function damageModifierText(modifier) {
  if (!modifier) return '';
  return (modifier > 0 ? ' + ' : ' − ') + Math.abs(modifier);
}

function attackFor(characterClass, level, modifiers, proficiency) {
  const weapon = characterClass.arme;
  const modifier = modifiers[weapon.carac];
  const damage = weaponDamageDie(weapon, level) + damageModifierText(modifier);
  return { nom: weapon.nom, bonus: proficiency + modifier, degats: damage + ' ' + weapon.type, nombre: attacksPerTurn(characterClass, level) };
}

function spellSlotsFor(table, level) {
  if (table === 'complet') return { emplacements: FULL_CASTER_SLOTS[level - 1] };
  if (table === 'demi') return { emplacements: FULL_CASTER_SLOTS[Math.ceil(level / 2) - 1] };
  if (table === 'tiers') return { emplacements: THIRD_CASTER_SLOTS[level - 1] };
  const [slotCount, slotLevel] = PACT_SLOTS[level - 1];
  return { pacte: { nombre: slotCount, niveau: slotLevel } };
}

function subclassCasterFor(className, subclassName) {
  const rule = SUBCLASS_CASTERS[className];
  return rule && subclassName && rule.motif.test(subclassName) ? rule : null;
}

function spellcastingFor(characterClass, level, modifiers, proficiency, subclassCaster) {
  const magic = characterClass.magie || (subclassCaster && { carac: subclassCaster.carac, table: 'tiers' });
  if (!magic) return null;
  const modifier = modifiers[magic.carac];
  const spellCounts = subclassCaster ? { mineurs: subclassCaster.sortsMineurs[level - 1], prepares: THIRD_CASTER_PREPARED_SPELLS[level - 1], liste: subclassCaster.liste || '' } : {};
  return Object.assign({ carac: magic.carac, dd: 8 + proficiency + modifier, attaque: proficiency + modifier }, spellCounts, spellSlotsFor(magic.table, level));
}

function pickSkills(characterClass) {
  const pool = characterClass.competences.slice();
  const picked = [];
  while (picked.length < characterClass.nbCompetences && pool.length) picked.push(pool.splice(cryptoRandomBelow(pool.length), 1)[0]);
  return picked.sort((first, second) => first.localeCompare(second, 'fr'));
}

function featuresUpTo(features, level, fromSubclass) {
  return (features || []).filter(feature => feature.niv <= level && !SKIPPED_FEATURE_NAMES.has(feature.nom))
    .map(feature => ({ niv: feature.niv, nom: feature.nom, desc: feature.desc, sousClasse: fromSubclass }));
}

function resourceMaximum(maximum, level, modifiers) {
  if (Array.isArray(maximum)) return maximum[level - 1] || 0;
  if (maximum && typeof maximum === 'object') return Math.max(maximum.min || 0, modifiers[maximum.mod] || 0);
  return Number(maximum) || 0;
}

function resourcesFrom(features, level, modifiers) {
  return (features || []).flatMap(feature => feature.fx || [])
    .filter(effect => effect.t === 'res' && (effect.niv || 1) <= level)
    .map(effect => ({ nom: effect.nom, max: resourceMaximum(effect.max, level, modifiers), repos: effect.repos || '' }))
    .filter(resource => resource.max > 0)
    .map(resource => resource.nom + ' : ' + resource.max + (resource.repos ? ' par ' + resource.repos : ''));
}

function generateSheet(className, level, subclass, classFeatures) {
  const hasSubclass = !!subclass && level >= SUBCLASS_LEVEL;
  const subclassFeatures = hasSubclass ? subclass.feats : [];
  const characterClass = CLASSES.find(candidate => candidate.nom === className);
  const subclassCaster = hasSubclass ? subclassCasterFor(className, subclass.nom) : null;
  const scores = abilityScoresFor(prioritiesFor(characterClass, subclassCaster), level);
  const modifiers = Object.fromEntries(ABILITY_KEYS.map(ability => [ability, abilityModifier(scores[ability])]));
  const proficiency = proficiencyBonus(level);
  const skills = pickSkills(characterClass);
  return {
    classe: className, niveau: level, car: scores, maitrise: proficiency,
    pv: hitPointsFor(characterClass, level, modifiers.con), de: 'd' + characterClass.de,
    ca: armorClassFor(characterClass, modifiers), init: modifiers.dex,
    perception: 10 + modifiers.sag + (skills.includes('Perception') ? proficiency : 0),
    sauvegardes: characterClass.sauvegardes, competences: skills,
    attaque: attackFor(characterClass, level, modifiers, proficiency),
    magie: spellcastingFor(characterClass, level, modifiers, proficiency, subclassCaster),
    sousclasse: hasSubclass ? subclass.nom : '',
    capacites: featuresUpTo(classFeatures, level, false).concat(featuresUpTo(subclassFeatures, level, true)),
    ressources: resourcesFrom((classFeatures || []).concat(subclassFeatures), level, modifiers).concat(hasSubclass ? resourcesFrom(subclass.fx ? [{ fx: subclass.fx }] : [], level, modifiers) : [])
  };
}

function savingThrowsHtml(sheet) {
  return ABILITY_KEYS.filter(ability => sheet.sauvegardes.includes(ability))
    .map(ability => ABILITY_SHORT_NAMES[ability] + ' ' + signed(abilityModifier(sheet.car[ability]) + sheet.maitrise)).join(', ');
}

function skillsHtml(sheet) {
  return sheet.competences.join(', ');
}

function abilityTableHtml(sheet) {
  const cells = ABILITY_KEYS.map(ability => `<div><b>${ABILITY_SHORT_NAMES[ability]}</b>${sheet.car[ability]} (${signed(abilityModifier(sheet.car[ability]))})</div>`);
  return `<div class="fp-car">${cells.join('')}</div>`;
}

function attackHtml(attack) {
  const count = attack.nombre > 1 ? attack.nombre + ' attaques par action : ' : '';
  return `${count}<i>${escapeHtml(attack.nom)}</i> ${signed(attack.bonus)} au toucher, ${escapeHtml(attack.degats)}`;
}

function spellSlotsText(magic) {
  if (magic.pacte) return magic.pacte.nombre + ' emplacement' + (magic.pacte.nombre > 1 ? 's' : '') + ' de pacte niv. ' + magic.pacte.niveau;
  return magic.emplacements.map((count, index) => 'niv. ' + (index + 1) + ' : ' + count).join('<br>');
}

function spellcastingHtml(magic) {
  if (!magic) return '';
  const counts = magic.prepares ? ` · ${magic.mineurs} sorts mineurs, ${magic.prepares} sorts préparés${magic.liste ? ' (liste du ' + magic.liste + ')' : ''}` : '';
  return `<p><b>Sorts</b> (${ABILITY_SHORT_NAMES[magic.carac]}) DD ${magic.dd}, attaque ${signed(magic.attaque)}${counts}</p><p><b>Emplacements</b><br>${spellSlotsText(magic)}</p>`;
}

function featureDescriptionHtml(description) {
  return escapeHtml(description).replace(/ ?; (?=niv\. \d)/g, '<br>').replace(/ : (?=niv\. \d)/, ' :<br>');
}

function featureHtml(feature) {
  const origin = feature.sousClasse ? ' · sous-classe' : '';
  return `<details class="fp-apt"><summary><b>${escapeHtml(feature.nom)}</b> <small>niv. ${feature.niv}${origin}</small></summary><p>${featureDescriptionHtml(feature.desc)}</p></details>`;
}

function featureGroupOf(feature) {
  return FEATURE_GROUPS.find(group => group.motif.test(feature.desc || '')).type;
}

function sheetFeatures(sheet) {
  if (sheet.capacites) return sheet.capacites;
  return (sheet.aptitudesSousClasse || []).map(feature => Object.assign({ sousClasse: true }, feature));
}

function featureGroupsHtml(sheet) {
  const features = sheetFeatures(sheet);
  return FEATURE_GROUPS.map(group => {
    const members = features.filter(feature => featureGroupOf(feature) === group.type);
    return members.length ? `<p class="fp-groupe"><b>${group.titre}</b></p>${members.map(featureHtml).join('')}` : '';
  }).join('');
}

function resourcesHtml(sheet) {
  const resources = sheet.ressources || sheet.aptitudes || [];
  return resources.length ? `<p><b>Ressources</b><br>${resources.map(escapeHtml).join('<br>')}</p>` : '';
}

function sheetTitle(sheet) {
  return escapeHtml(sheet.classe) + (sheet.sousclasse ? ' (' + escapeHtml(sheet.sousclasse) + ')' : '') + ' niveau ' + sheet.niveau;
}

function sheetHtml(sheet) {
  if (!sheet) return '';
  return `<div class="fp">
<p class="fp-tete">${sheetTitle(sheet)}</p>
<p><b>CA</b> ${sheet.ca.valeur} (${escapeHtml(sheet.ca.detail)}) · <b>PV</b> ${sheet.pv} (dés de vie ${sheet.niveau}${sheet.de}) · <b>Initiative</b> ${signed(sheet.init)}</p>
${abilityTableHtml(sheet)}
<p><b>Maîtrise</b> ${signed(sheet.maitrise)} · <b>Perception passive</b> ${sheet.perception}</p>
<p><b>Sauvegardes</b> ${savingThrowsHtml(sheet)}</p>
<p><b>Compétences</b> ${skillsHtml(sheet)}</p>
<p><b>Attaque</b> ${attackHtml(sheet.attaque)}</p>
${spellcastingHtml(sheet.magie)}${resourcesHtml(sheet)}${featureGroupsHtml(sheet)}</div>`;
}

window.GenerateurFiche = {
  classes: () => CLASSES.map(characterClass => characterClass.nom),
  generate: generateSheet,
  SUBCLASS_LEVEL,
  html: sheetHtml
};
})();
