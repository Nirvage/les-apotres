const PORTRAIT_MAX_SIZE = 320;
const PORTRAIT_QUALITY = 0.82;
const PROPOSED_NAME_COUNT = 8;
const MIN_LEVEL = 1;
const MAX_LEVEL = 20;
const NEW_CHARACTER_QUERY = 'nouveau';
const RANDOM_SUBCLASS = '?';
const NO_SUBCLASS = '';

let selectedCategory = 'classique';
let openedCharacterId = null;
let subclassesByClass = {};
let classFeaturesByClass = {};

function campaignCharacters() {
  return Campagnes.current().pnjs;
}

function openedCharacter() {
  return campaignCharacters().find(character => character.id === openedCharacterId) || null;
}

function blankCharacter() {
  return { id: Campagnes.newId('p'), nom: '', race: '', image: '', actions: '', fiche: null };
}

function characterSubtitle(character) {
  const classPart = character.fiche ? character.fiche.classe + ' niv. ' + character.fiche.niveau : '';
  return [character.race, classPart].filter(Boolean).join(' · ');
}

function portraitHtml(image, name) {
  if (image) return `<img src="${image}" alt="${escapeHtml(name)}">`;
  return `<span aria-hidden="true">${escapeHtml((name || '?').charAt(0).toUpperCase())}</span>`;
}

function characterCardHtml(character) {
  const current = character.id === openedCharacterId;
  return `<button type="button" class="pnj-carte" data-ouvrir="${character.id}" aria-pressed="${current}"><span class="mini">${portraitHtml(character.image, character.nom)}</span><span class="txt"><b>${escapeHtml(character.nom || 'Sans nom')}</b><small>${escapeHtml(characterSubtitle(character))}</small></span></button>`;
}

function renderCharacterList() {
  const cards = campaignCharacters().map(characterCardHtml).join('');
  $('#liste').innerHTML = cards + '<button type="button" class="pnj-carte nouveau" data-nouveau="1">+ Nouveau PNJ</button>';
}

function renderPortrait(character) {
  $('#portrait').innerHTML = portraitHtml(character.image, character.nom);
  $('#bSansImage').hidden = !character.image;
}

function renderSheet(character) {
  $('#fiche').innerHTML = GenerateurFiche.html(character.fiche);
  if (!character.fiche) return;
  $('#classe').value = character.fiche.classe;
  $('#niveau').value = character.fiche.niveau;
  fillSubclassSelect(character.fiche.sousclasse || NO_SUBCLASS);
}

function subclassNamesOf(className) {
  return Object.keys(subclassesByClass[className] || {}).sort((first, second) => first.localeCompare(second, 'fr'));
}

function fillSubclassSelect(selectedName) {
  const select = $('#sousClasse');
  const reachesSubclassLevel = selectedSheetLevel() >= GenerateurFiche.SUBCLASS_LEVEL;
  select.innerHTML = '';
  select.disabled = !reachesSubclassLevel;
  if (!reachesSubclassLevel) {
    select.add(new Option('Dès le niveau ' + GenerateurFiche.SUBCLASS_LEVEL, NO_SUBCLASS));
    return;
  }
  select.add(new Option('Au hasard', RANDOM_SUBCLASS));
  select.add(new Option('Aucune', NO_SUBCLASS));
  subclassNamesOf($('#classe').value).forEach(name => select.add(new Option(name, name)));
  select.value = selectedName === undefined ? RANDOM_SUBCLASS : selectedName;
  if (select.selectedIndex < 0) select.value = RANDOM_SUBCLASS;
}

function refreshSubclassSelect() {
  fillSubclassSelect($('#sousClasse').disabled ? undefined : $('#sousClasse').value);
}

function chosenSubclass() {
  const className = $('#classe').value;
  const names = subclassNamesOf(className);
  const choice = $('#sousClasse').value;
  if ($('#sousClasse').disabled || choice === NO_SUBCLASS || !names.length) return null;
  const name = choice === RANDOM_SUBCLASS ? randomItem(names) : choice;
  return Object.assign({ nom: name }, subclassesByClass[className][name]);
}

function renderEditor() {
  const character = openedCharacter();
  $('#editeur').hidden = !character;
  if (!character) return;
  $('#nom').value = character.nom;
  $('#race').value = character.race;
  $('#actions').value = character.actions;
  renderPortrait(character);
  renderSheet(character);
}

function renderPage() {
  const isGameMaster = isGameMasterActive();
  $('#lock').hidden = isGameMaster;
  $('#mj').hidden = !isGameMaster;
  if (!isGameMaster) return;
  Campagnes.renderPicker($('#campagne'), switchCampaign);
  if (!openedCharacter()) openedCharacterId = null;
  renderCharacterList();
  renderEditor();
}

function switchCampaign() {
  openedCharacterId = null;
  renderPage();
}

function saveAndRefreshList() {
  Campagnes.save();
  renderCharacterList();
}

function openCharacter(characterId) {
  openedCharacterId = characterId;
  history.replaceState(null, '', '#' + characterId);
  renderPage();
  $('#editeur').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function createCharacter() {
  const character = blankCharacter();
  campaignCharacters().push(character);
  Campagnes.save();
  openCharacter(character.id);
  $('#nom').focus();
}

function handleListClick(event) {
  const card = event.target.closest('[data-ouvrir], [data-nouveau]');
  if (!card) return;
  if (card.dataset.nouveau) createCharacter();
  else openCharacter(card.dataset.ouvrir);
}

function updateOpenedField(field, value) {
  const character = openedCharacter();
  if (!character) return;
  character[field] = value;
  saveAndRefreshList();
}

function deleteOpenedCharacter() {
  const character = openedCharacter();
  if (!character || !confirm('Supprimer « ' + (character.nom || 'ce PNJ') + ' » ?')) return;
  Campagnes.current().pnjs = campaignCharacters().filter(candidate => candidate.id !== character.id);
  openedCharacterId = null;
  history.replaceState(null, '', location.pathname);
  Campagnes.save();
  renderPage();
  showMessage('PNJ supprimé');
}

function selectedSheetLevel() {
  const level = parseInt($('#niveau').value, 10) || MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level));
}

function generateSheetForOpenedCharacter() {
  const character = openedCharacter();
  if (!character) return;
  character.fiche = GenerateurFiche.generate($('#classe').value, selectedSheetLevel(), chosenSubclass(), classFeaturesByClass[$('#classe').value]);
  saveAndRefreshList();
  renderSheet(character);
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = URL.createObjectURL(file);
  });
}

function resizedPortrait(image) {
  const scale = Math.min(1, PORTRAIT_MAX_SIZE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', PORTRAIT_QUALITY);
}

async function setPortraitFromFile(event) {
  const file = event.target.files[0];
  event.target.value = '';
  const character = openedCharacter();
  if (!file || !character) return;
  try {
    const image = await loadImage(file);
    character.image = resizedPortrait(image);
    URL.revokeObjectURL(image.src);
    saveAndRefreshList();
    renderPortrait(character);
  } catch (error) {
    showMessage('Image illisible');
  }
}

function removePortrait() {
  updateOpenedField('image', '');
  renderPortrait(openedCharacter());
}

function renderCategoryButtons() {
  $$('.seg button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.categorie === selectedCategory)));
}

function fillGeneratorRaces() {
  const select = $('#genRace');
  select.innerHTML = '';
  GenerateurNoms.races(selectedCategory).forEach(race => select.add(new Option(race.n, race.n)));
  describeGeneratorRace();
}

function describeGeneratorRace() {
  const race = GenerateurNoms.race($('#genRace').value);
  if (!race) return;
  $('#rdesc').textContent = race.desc;
  $('#genreField').hidden = !GenerateurNoms.hasGenders(race);
}

function selectCategory(event) {
  const button = event.target.closest('[data-categorie]');
  if (!button || button.dataset.categorie === selectedCategory) return;
  selectedCategory = button.dataset.categorie;
  renderCategoryButtons();
  fillGeneratorRaces();
  $('#noms').innerHTML = '';
}

function proposeNames() {
  const names = GenerateurNoms.generate($('#genRace').value, $('#genre').value, PROPOSED_NAME_COUNT);
  $('#noms').innerHTML = names.map(name => `<button type="button" class="nom" data-nom="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('');
}

function chooseProposedName(event) {
  const button = event.target.closest('[data-nom]');
  const character = openedCharacter();
  if (!button || !character) return;
  character.nom = button.dataset.nom;
  if (!character.race) character.race = $('#genRace').value;
  saveAndRefreshList();
  renderEditor();
  showMessage('Nom choisi : ' + character.nom);
}

function openRequestedCharacter() {
  if (location.search.includes(NEW_CHARACTER_QUERY)) {
    history.replaceState(null, '', location.pathname);
    createCharacter();
    return;
  }
  const requestedId = decodeURIComponent(location.hash.slice(1));
  if (campaignCharacters().some(character => character.id === requestedId)) openedCharacterId = requestedId;
}

function applySavedCampaigns(saved, character) {
  Campagnes.load(saved, character);
  renderPage();
}

async function loadNameGenerator() {
  try {
    await GenerateurNoms.load();
    fillGeneratorRaces();
  } catch (error) {
    $('#rdesc').textContent = 'Impossible de charger les noms.';
  }
}

async function loadSubclasses() {
  try {
    [subclassesByClass, classFeaturesByClass] = await Promise.all([fetchJson('assets/json/vf/sousclasses.json'), fetchJson('assets/json/vf/capacites.json')]);
  } catch (error) {
    subclassesByClass = {};
    classFeaturesByClass = {};
  }
  refreshSubclassSelect();
  renderEditor();
}

GenerateurFiche.classes().forEach(className => $('#classe').add(new Option(className, className)));
fillSubclassSelect();
Persos.init({ gameMaster: true, part: Campagnes.PART, mount: $('#persos'), msg: showMessage, collect: Campagnes.payload, apply: applySavedCampaigns, onName: renderPage });
$('#liste').addEventListener('click', handleListClick);
$('#nom').addEventListener('input', event => updateOpenedField('nom', event.target.value));
$('#race').addEventListener('input', event => updateOpenedField('race', event.target.value));
$('#actions').addEventListener('input', event => updateOpenedField('actions', event.target.value));
$('#fichierImage').addEventListener('change', setPortraitFromFile);
$('#bSansImage').addEventListener('click', removePortrait);
$('#bFiche').addEventListener('click', generateSheetForOpenedCharacter);
$('#classe').addEventListener('change', () => fillSubclassSelect());
$('#niveau').addEventListener('input', refreshSubclassSelect);
$('#bSuppr').addEventListener('click', deleteOpenedCharacter);
$('.seg').addEventListener('click', selectCategory);
$('#genRace').addEventListener('change', describeGeneratorRace);
$('#bNoms').addEventListener('click', proposeNames);
$('#noms').addEventListener('click', chooseProposedName);
if (isGameMasterActive()) openRequestedCharacter();
renderPage();
loadNameGenerator();
loadSubclasses();
