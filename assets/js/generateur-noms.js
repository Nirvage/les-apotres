(() => {
const GENDERS = ['m', 'f'];
const NEUTRAL_GENDER = 'x';
const WHOLE_NAME_CHANCE = 0.25;
const NEUTRAL_POOL_CHANCE = 0.3;
const EPITHET_CHANCE = 0.4;
const MAX_ATTEMPTS_PER_NAME = 20;

let races = [];

function chance(probability) {
  return cryptoRandomBelow(1000) < probability * 1000;
}

function gendersOf(race) {
  return GENDERS.filter(gender => race[gender]);
}

function hasSyllables(pattern) {
  return pattern.d.length > 0 && pattern.f.length > 0;
}

function hasWholeNames(pattern) {
  return Array.isArray(pattern.e) && pattern.e.length > 0;
}

function nameFromPattern(pattern) {
  const useWholeName = hasWholeNames(pattern) && (!hasSyllables(pattern) || chance(WHOLE_NAME_CHANCE));
  if (useWholeName) return randomItem(pattern.e);
  return randomItem(pattern.d) + randomItem(pattern.f);
}

function capitalized(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function chooseGender(race, requestedGender) {
  const available = gendersOf(race);
  if (!available.length) return NEUTRAL_GENDER;
  if (available.includes(requestedGender)) return requestedGender;
  return randomItem(available);
}

function givenNamePattern(race, gender) {
  const neutralIsExtraPool = gender !== NEUTRAL_GENDER && race[NEUTRAL_GENDER];
  if (neutralIsExtraPool && chance(NEUTRAL_POOL_CHANCE)) return race[NEUTRAL_GENDER];
  return race[gender];
}

function fullName(givenName, familyName, race) {
  if (!familyName) return givenName;
  return race.ordre === 'clan' ? familyName + ' ' + givenName : givenName + ' ' + familyName;
}

function generateName(race, requestedGender) {
  const gender = chooseGender(race, requestedGender);
  const givenName = capitalized(nameFromPattern(givenNamePattern(race, gender)));
  const familyName = race.fam ? capitalized(nameFromPattern(race.fam)) : '';
  const epithet = race.ep && chance(EPITHET_CHANCE) ? ' ' + randomItem(race.ep) : '';
  return fullName(givenName, familyName, race) + epithet;
}

function generateUniqueNames(raceName, requestedGender, count) {
  const race = races.find(candidate => candidate.n === raceName);
  if (!race) return [];
  const names = new Set();
  for (let attempt = 0; names.size < count && attempt < count * MAX_ATTEMPTS_PER_NAME; attempt++) names.add(generateName(race, requestedGender));
  return [...names];
}

async function loadRaces() {
  races = await fetchJson('assets/json/vf/noms.json');
  return races;
}

window.GenerateurNoms = {
  load: loadRaces,
  generate: generateUniqueNames,
  races: category => races.filter(race => race.cat === category),
  race: raceName => races.find(race => race.n === raceName),
  hasGenders: race => gendersOf(race).length > 1
};
})();
