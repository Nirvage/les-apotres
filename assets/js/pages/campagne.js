const MAX_SHOWN_EVENTS = 8;
const ACTIONS_EXCERPT_LENGTH = 140;
const CHARACTER_SHEET_PAGE = 'fiche.html';
const CARDS_PAGE = 'cartes.html';

function currentCampaign() {
  return Campagnes.current();
}

function playerSheets() {
  return Monstres.fiches();
}

function attachedPlayerSheets() {
  const sheets = playerSheets();
  return currentCampaign().pjs.map(characterId => sheets.find(sheet => sheet.id === characterId)).filter(Boolean);
}

function sheetLine(sheet) {
  const parts = [
    sheet.cl ? escapeHtml(sheet.cl) + ' niv. ' + sheet.niveau : 'Niveau ' + sheet.niveau,
    sheet.ca != null ? 'CA ' + sheet.ca : '',
    sheet.pvmax ? 'PV ' + sheet.pv + '/' + sheet.pvmax : '',
    'Init ' + (sheet.init >= 0 ? '+' : '') + sheet.init,
    sheet.pp ? 'Perception passive ' + sheet.pp : ''
  ];
  return parts.filter(Boolean).join(' · ');
}

function playerHtml(sheet) {
  return `<div class="ligne"><div class="txt"><b>${escapeHtml(sheet.nom)}</b><small>${sheetLine(sheet)}</small></div><button type="button" class="btn" data-fiche="${sheet.id}">Ouvrir la fiche</button><button type="button" class="x" data-retirer="${sheet.id}" aria-label="Retirer ${escapeHtml(sheet.nom)}">×</button></div>`;
}

function renderPlayers() {
  const attached = attachedPlayerSheets();
  $('#pjs').innerHTML = attached.length ? attached.map(playerHtml).join('') : '<p class="vide">Aucun personnage joueur dans cette campagne.</p>';
  const available = playerSheets().filter(sheet => !currentCampaign().pjs.includes(sheet.id));
  const select = $('#pjAjout');
  select.innerHTML = '';
  available.forEach(sheet => select.add(new Option(sheet.nom, sheet.id)));
  select.parentElement.hidden = !available.length;
}

function portraitHtml(character) {
  if (character.image) return `<img src="${character.image}" alt="">`;
  return escapeHtml((character.nom || '?').charAt(0).toUpperCase());
}

function excerpt(text) {
  const clean = String(text || '').trim();
  return clean.length > ACTIONS_EXCERPT_LENGTH ? clean.slice(0, ACTIONS_EXCERPT_LENGTH) + '…' : clean;
}

function nonPlayerHtml(character) {
  const subtitle = [character.race, character.fiche ? character.fiche.classe + ' niv. ' + character.fiche.niveau : ''].filter(Boolean).join(' · ');
  return `<a class="ligne pnj" href="pnj.html#${character.id}"><span class="mini">${portraitHtml(character)}</span><span class="txt"><b>${escapeHtml(character.nom || 'Sans nom')}</b><small>${escapeHtml(subtitle)}</small>${character.actions ? '<em>' + escapeHtml(excerpt(character.actions)) + '</em>' : ''}</span><span class="modif">Modifier</span></a>`;
}

function renderNonPlayers() {
  const characters = currentCampaign().pnjs;
  $('#pnjs').innerHTML = characters.length ? characters.map(nonPlayerHtml).join('') : '<p class="vide">Aucun PNJ pour l’instant.</p>';
}

function segmentNames(segmentsText) {
  return String(segmentsText || '').split('\n').map(line => line.trim().replace(/^[*+]/, '').split(';')[0].trim()).filter(Boolean);
}

function compareDates(first, second) {
  return first.y - second.y || first.s - second.s || first.j - second.j;
}

function dateText(date, names, era) {
  return date.j + ' ' + (names[date.s] || '') + ' ' + date.y + (era ? ' ' + era : '');
}

function eventHtml(event, names, era) {
  return `<li><span>${escapeHtml(dateText(event, names, era))}</span> ${escapeHtml(event.t)}${event.n ? '<small>' + escapeHtml(event.n) + '</small>' : ''}</li>`;
}

function renderCalendar() {
  const calendar = currentCampaign().calendrier;
  if (!calendar || !calendar.cal) {
    $('#calendrier').innerHTML = '<p class="vide">Le calendrier de cette campagne n’est pas encore commencé.</p>';
    return;
  }
  const names = segmentNames(calendar.cal.segs);
  const era = calendar.cal.ere;
  const events = (calendar.evts || []).slice().sort(compareDates).slice(-MAX_SHOWN_EVENTS);
  const today = `<p class="jour">Aujourd’hui : <b>${escapeHtml(dateText(calendar.jour, names, era))}</b></p>`;
  const list = events.length ? '<ul class="evts">' + events.map(event => eventHtml(event, names, era)).join('') + '</ul>' : '<p class="vide">Aucun événement noté.</p>';
  $('#calendrier').innerHTML = today + list;
}

function drawsOf(characterId) {
  const character = Persos.byId(characterId);
  const draws = character && character.cartes && character.cartes.data && character.cartes.data.tirages;
  return Array.isArray(draws) ? draws : [];
}

function drawHtml(draw) {
  const date = draw.t ? new Date(draw.t).toLocaleDateString('fr-FR') : '';
  return `<li>${escapeHtml(draw.n)}${draw.note ? ' : ' + escapeHtml(draw.note) : ''}${date ? ' <small>' + date + '</small>' : ''}</li>`;
}

function playerDrawsHtml(sheet) {
  const draws = drawsOf(sheet.id);
  if (!draws.length) return '';
  return `<div class="tirages"><b>${escapeHtml(sheet.nom)}</b><ul>${draws.map(drawHtml).join('')}</ul></div>`;
}

function renderDraws() {
  const html = attachedPlayerSheets().map(playerDrawsHtml).join('');
  $('#cartes').innerHTML = html || '<p class="vide">Aucune carte tirée par les personnages de la campagne. Les tirages se font sur la page <a href="' + CARDS_PAGE + '">Cartes merveilleuses</a> de chaque personnage.</p>';
}

function renderPage() {
  const isGameMaster = isGameMasterActive();
  $('#lock').hidden = isGameMaster;
  $('#mj').hidden = !isGameMaster;
  if (!isGameMaster) return;
  Campagnes.renderPicker($('#campagne'), renderPage);
  $('#nomCampagne').value = currentCampaign().nom;
  renderPlayers();
  renderNonPlayers();
  renderCalendar();
  renderDraws();
}

function renameCampaign(event) {
  currentCampaign().nom = event.target.value;
  Campagnes.save();
  Campagnes.renderPicker($('#campagne'), renderPage);
}

function deleteCampaign() {
  const campaign = currentCampaign();
  if (!confirm('Supprimer la campagne « ' + campaign.nom + ' », ses PNJ et son calendrier ? Les fiches des personnages joueurs sont gardées.')) return;
  Campagnes.remove(campaign.id);
  renderPage();
  showMessage('Campagne supprimée');
}

function addPlayer() {
  const characterId = $('#pjAjout').value;
  if (!characterId) return;
  currentCampaign().pjs.push(characterId);
  Campagnes.save();
  renderPage();
}

function removePlayer(characterId) {
  currentCampaign().pjs = currentCampaign().pjs.filter(candidate => candidate !== characterId);
  Campagnes.save();
  renderPage();
}

function openPlayerSheet(characterId) {
  Persos.activate(characterId);
  location.href = CHARACTER_SHEET_PAGE;
}

function handlePlayersClick(event) {
  const { fiche, retirer } = event.target.dataset;
  if (fiche) openPlayerSheet(fiche);
  if (retirer) removePlayer(retirer);
}

function applySavedCampaigns(saved, character) {
  Campagnes.load(saved, character);
  renderPage();
}

Persos.init({ gameMaster: true, part: Campagnes.PART, mount: $('#persos'), msg: showMessage, collect: Campagnes.payload, apply: applySavedCampaigns, onName: renderPage });
$('#nomCampagne').addEventListener('input', renameCampaign);
$('#bSupprCampagne').addEventListener('click', deleteCampaign);
$('#bAjoutPj').addEventListener('click', addPlayer);
$('#pjs').addEventListener('click', handlePlayersClick);
