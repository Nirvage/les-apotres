const GENDERS = ['m', 'f'];
const NEUTRAL_GENDER = 'x';
const WHOLE_NAME_CHANCE = 0.25;
const NEUTRAL_POOL_CHANCE = 0.3;
const EPITHET_CHANCE = 0.4;
const MAX_ATTEMPTS_PER_NAME = 20;
const GENDER_LABELS = { m: 'masculin', f: 'féminin' };

let races = [];
let selectedCategory = 'classique';
let generatedNames = [];
let keptNames = [];

function chance(probability) {
  return cryptoRandomBelow(1000) < probability * 1000;
}

function racesOfCategory(category) {
  return races.filter(race => race.cat === category);
}

function selectedRace() {
  return races.find(race => race.n === $('#race').value) || racesOfCategory(selectedCategory)[0];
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
  return { nom: fullName(givenName, familyName, race) + epithet, race: race.n, genre: gender };
}

function generateUniqueNames(race, requestedGender, count) {
  const names = new Map();
  for (let attempt = 0; names.size < count && attempt < count * MAX_ATTEMPTS_PER_NAME; attempt++) {
    const name = generateName(race, requestedGender);
    if (!names.has(name.nom)) names.set(name.nom, name);
  }
  return [...names.values()];
}

function isKept(nameText) {
  return keptNames.some(kept => kept.nom === nameText);
}

function nameDetails(name) {
  return name.race + (GENDER_LABELS[name.genre] ? ' · ' + GENDER_LABELS[name.genre] : '');
}

function generatedNameHtml(name, index) {
  const kept = isKept(name.nom);
  return `<button type="button" class="nom" data-index="${index}" aria-pressed="${kept}">${escapeHtml(name.nom)}<span>${kept ? '★' : '☆'}</span></button>`;
}

function keptNameHtml(name, index) {
  return `<li><b>${escapeHtml(name.nom)}</b><small>${escapeHtml(nameDetails(name))}</small><button type="button" data-remove="${index}" aria-label="Retirer ${escapeHtml(name.nom)}">×</button></li>`;
}

function renderGeneratedNames() {
  $('#resultats').hidden = !generatedNames.length;
  $('#noms').innerHTML = generatedNames.map(generatedNameHtml).join('');
}

function renderKeptNames() {
  $('#retenus').hidden = !keptNames.length;
  $('#liste').innerHTML = keptNames.map(keptNameHtml).join('');
}

function renderCategoryButtons() {
  $$('.seg button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.categorie === selectedCategory)));
}

function fillRaceSelect() {
  const select = $('#race');
  select.innerHTML = '';
  racesOfCategory(selectedCategory).forEach(race => select.add(new Option(race.n, race.n)));
}

function describeSelectedRace() {
  const race = selectedRace();
  if (!race) return;
  $('#rdesc').textContent = race.desc;
  $('#genreField').hidden = gendersOf(race).length < 2;
}

function renderPage() {
  const isGameMaster = isGameMasterActive();
  $('#lock').hidden = isGameMaster;
  $('#mj').hidden = !isGameMaster;
  if (!isGameMaster) return;
  renderGeneratedNames();
  renderKeptNames();
}

function selectCategory(event) {
  const button = event.target.closest('[data-categorie]');
  if (!button || button.dataset.categorie === selectedCategory) return;
  selectedCategory = button.dataset.categorie;
  renderCategoryButtons();
  fillRaceSelect();
  describeSelectedRace();
}

function generateNames() {
  const race = selectedRace();
  if (!race) return;
  generatedNames = generateUniqueNames(race, $('#genre').value, Number($('#nombre').value));
  renderGeneratedNames();
}

function toggleKeptName(event) {
  const button = event.target.closest('.nom');
  if (!button) return;
  const name = generatedNames[button.dataset.index];
  keptNames = isKept(name.nom) ? keptNames.filter(kept => kept.nom !== name.nom) : [...keptNames, name];
  Persos.save();
  renderPage();
}

function removeKeptName(event) {
  const index = event.target.dataset.remove;
  if (index === undefined) return;
  keptNames.splice(Number(index), 1);
  Persos.save();
  renderPage();
}

function clearKeptNames() {
  if (!confirm('Effacer tous les noms retenus ?')) return;
  keptNames = [];
  Persos.save();
  renderPage();
}

async function copyKeptNames() {
  const text = keptNames.map(name => name.nom + ' (' + nameDetails(name) + ')').join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showMessage('Liste copiée');
  } catch (error) {
    showMessage('Copie impossible');
  }
}

function applySavedNames(saved) {
  const savedNames = saved && saved.data && saved.data.retenus;
  keptNames = Array.isArray(savedNames) ? savedNames : [];
  renderPage();
}

async function loadRaces() {
  try {
    races = await fetchJson('assets/json/vf/noms.json');
    fillRaceSelect();
    describeSelectedRace();
  } catch (error) {
    $('#rdesc').textContent = 'Impossible de charger les noms.';
  }
}

Persos.init({ part: 'noms', mount: $('#persos'), msg: showMessage, collect: () => ({ version: 1, type: 'noms-dnd-5e', data: { retenus: keptNames } }), apply: applySavedNames, onName: renderPage });
$('.seg').addEventListener('click', selectCategory);
$('#race').addEventListener('change', describeSelectedRace);
$('#bGen').addEventListener('click', generateNames);
$('#noms').addEventListener('click', toggleKeptName);
$('#liste').addEventListener('click', removeKeptName);
$('#bVider').addEventListener('click', clearKeptNames);
$('#bCopier').addEventListener('click', copyKeptNames);
loadRaces();
