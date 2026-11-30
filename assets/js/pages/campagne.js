const MAX_SHOWN_EVENTS = 8;
const ACTIONS_EXCERPT_LENGTH = 140;
const ABILITY_FIELDS = [['for', 'For', 1, 30], ['dex', 'Dex', 1, 30], ['con', 'Con', 1, 30], ['int', 'Int', 1, 30], ['sag', 'Sag', 1, 30], ['cha', 'Cha', 1, 30]];
const MAIN_NUMBER_FIELDS = [['niveau', 'Niveau', 1, 20], ['ca', 'CA', 0, 40], ['pvmax', 'PV max', 1, 999]];
const EXTRA_NUMBER_FIELDS = [['binit', 'Init. en plus', -10, 20], ['pp', 'Perc. passive', 0, 40]];
const NUMBER_FIELD_LIMITS = Object.fromEntries([...MAIN_NUMBER_FIELDS, ...ABILITY_FIELDS, ...EXTRA_NUMBER_FIELDS].map(([field, , minimum, maximum]) => [field, [minimum, maximum]]));

const abilityModifier = score => Math.floor((score - 10) / 2);
const signed = value => (value >= 0 ? '+' : '') + value;

function currentCampaign() {
  return Campagnes.current();
}

function campaignPlayers() {
  return currentCampaign().pjs;
}

function playerInitiative(player) {
  return (player.dex ? abilityModifier(player.dex) : 0) + (player.binit || 0);
}

function playerPassivePerception(player) {
  if (player.pp != null) return player.pp;
  return player.sag ? 10 + abilityModifier(player.sag) : null;
}

function playerSummary(player) {
  const passivePerception = playerPassivePerception(player);
  return [
    (player.cl ? player.cl + ' ' : '') + 'niv. ' + (player.niveau || 1),
    player.ca != null ? 'CA ' + player.ca : '',
    player.pvmax ? 'PV ' + player.pvmax : '',
    'Init ' + signed(playerInitiative(player)),
    passivePerception != null ? 'Perception passive ' + passivePerception : ''
  ].filter(Boolean).join(' · ');
}

function numberFieldHtml([field, label, minimum, maximum], player) {
  return `<label><small>${label}</small><input type="number" inputmode="numeric" min="${minimum}" max="${maximum}" data-champ="${field}" value="${player[field] ?? ''}"></label>`;
}

function drawLineHtml(draw, drawIndex) {
  return `<li>${escapeHtml(draw.n)}${draw.note ? ' : ' + escapeHtml(draw.note) : ''} <button type="button" class="x" data-retirer-carte="${drawIndex}" aria-label="Retirer la carte ${escapeHtml(draw.n)}">×</button></li>`;
}

function playerDrawsEditorHtml(player) {
  return `<div class="cartes-pj"><small>Cartes merveilleuses tirées</small><ul>${player.cartes.map(drawLineHtml).join('')}</ul>
<div class="ajout"><input data-nouvelle-carte placeholder="Carte tirée (Soleil, Lune…)"><input data-nouvelle-note placeholder="Note (facultative)"><button type="button" class="btn" data-ajouter-carte="1">Ajouter</button></div></div>`;
}

function playerEditorHtml(player, index) {
  return `<details class="pj" data-pj="${index}"${player.nom ? '' : ' open'}>
<summary><b>${escapeHtml(player.nom || 'Nouveau personnage')}</b><small class="resume">${escapeHtml(playerSummary(player))}</small></summary>
<div class="pj-champs">
<label class="large"><small>Nom</small><input data-champ="nom" value="${escapeHtml(player.nom || '')}" placeholder="Nom du personnage"></label>
<label class="large"><small>Classe</small><input data-champ="cl" value="${escapeHtml(player.cl || '')}" placeholder="Guerrier, magicienne…"></label>
${MAIN_NUMBER_FIELDS.map(field => numberFieldHtml(field, player)).join('')}
</div>
<div class="pj-champs car">${ABILITY_FIELDS.map(field => numberFieldHtml(field, player)).join('')}${EXTRA_NUMBER_FIELDS.map(field => numberFieldHtml(field, player)).join('')}</div>
<label class="notes"><small>Notes</small><textarea data-champ="notes" rows="3" placeholder="Historique, objets, liens avec les PNJ…">${escapeHtml(player.notes || '')}</textarea></label>
${playerDrawsEditorHtml(player)}
<div class="pied"><button type="button" class="suppr" data-supprimer-pj="1">Supprimer ce personnage</button></div>
</details>`;
}

function renderPlayers() {
  const players = campaignPlayers();
  $('#pjs').innerHTML = players.length ? players.map(playerEditorHtml).join('') : '<p class="vide">Aucun personnage joueur dans cette campagne.</p>';
}

function playerOfElement(element) {
  const row = element.closest('[data-pj]');
  const player = row && campaignPlayers()[row.dataset.pj];
  return player ? { row, player } : null;
}

function clampedNumber(field, rawValue) {
  const value = parseInt(rawValue, 10);
  if (isNaN(value)) return null;
  const [minimum, maximum] = NUMBER_FIELD_LIMITS[field];
  return Math.min(maximum, Math.max(minimum, value));
}

function editPlayerField(event) {
  const field = event.target.dataset.champ;
  const target = field && playerOfElement(event.target);
  if (!target) return;
  target.player[field] = NUMBER_FIELD_LIMITS[field] ? clampedNumber(field, event.target.value) : event.target.value;
  Campagnes.save();
  target.row.querySelector('summary b').textContent = target.player.nom || 'Nouveau personnage';
  target.row.querySelector('.resume').textContent = playerSummary(target.player);
  renderDraws();
}

function addPlayer() {
  campaignPlayers().push({ id: Campagnes.newId('j'), nom: '', niveau: 1, cartes: [] });
  Campagnes.save();
  renderPlayers();
  const nameInputs = $$('#pjs [data-champ=nom]');
  nameInputs[nameInputs.length - 1].focus();
}

function deletePlayer(target) {
  if (!confirm('Supprimer « ' + (target.player.nom || 'ce personnage') + ' » de la campagne ?')) return;
  campaignPlayers().splice(Number(target.row.dataset.pj), 1);
  Campagnes.save();
  renderPlayers();
  renderDraws();
}

function refreshPlayerKeepingOpen(row) {
  const index = row.dataset.pj;
  renderPlayers();
  $('#pjs').querySelector(`[data-pj="${index}"]`).open = true;
  renderDraws();
}

function addDraw(target) {
  const cardInput = target.row.querySelector('[data-nouvelle-carte]');
  const cardName = cardInput.value.trim();
  if (!cardName) {
    cardInput.focus();
    return;
  }
  target.player.cartes.push({ n: cardName, note: target.row.querySelector('[data-nouvelle-note]').value.trim(), t: new Date().toISOString() });
  Campagnes.save();
  refreshPlayerKeepingOpen(target.row);
}

function removeDraw(target, drawIndex) {
  target.player.cartes.splice(drawIndex, 1);
  Campagnes.save();
  refreshPlayerKeepingOpen(target.row);
}

function handlePlayersClick(event) {
  const target = playerOfElement(event.target);
  if (!target) return;
  const { supprimerPj, ajouterCarte, retirerCarte } = event.target.dataset;
  if (supprimerPj) deletePlayer(target);
  if (ajouterCarte) addDraw(target);
  if (retirerCarte !== undefined) removeDraw(target, Number(retirerCarte));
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

function drawHtml(draw) {
  const date = draw.t ? new Date(draw.t).toLocaleDateString('fr-FR') : '';
  return `<li>${escapeHtml(draw.n)}${draw.note ? ' : ' + escapeHtml(draw.note) : ''}${date ? ' <small>' + date + '</small>' : ''}</li>`;
}

function playerDrawsHtml(player) {
  if (!player.cartes.length) return '';
  return `<div class="tirages"><b>${escapeHtml(player.nom || 'Sans nom')}</b><ul>${player.cartes.map(drawHtml).join('')}</ul></div>`;
}

function renderDraws() {
  const html = campaignPlayers().map(playerDrawsHtml).join('');
  $('#cartes').innerHTML = html || '<p class="vide">Aucune carte tirée. Note les tirages dans la fiche de chaque personnage joueur, plus haut.</p>';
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
  if (!confirm('Supprimer la campagne « ' + campaign.nom + ' », ses personnages, ses PNJ et son calendrier ?')) return;
  Campagnes.remove(campaign.id);
  renderPage();
  showMessage('Campagne supprimée');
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
$('#pjs').addEventListener('input', editPlayerField);
