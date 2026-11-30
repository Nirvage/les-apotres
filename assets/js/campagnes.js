(() => {
const CAMPAIGNS_PART = 'campagnes';
const LEGACY_CALENDAR_PART = 'calendrier';
const DEFAULT_CAMPAIGN_NAME = 'Ma campagne';
const LEGACY_PARTY_STORAGE_KEY = 'dnd_groupe_v1';

let campaignState = { liste: [], cur: null };

function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function blankCampaign(name) {
  return { id: newId('c'), nom: name, pnjs: [], pjs: [], calendrier: null };
}

function legacyCalendarOf(character) {
  const saved = character && character[LEGACY_CALENDAR_PART];
  return saved && saved.data && saved.data.cal ? saved.data : null;
}

function legacyParty() {
  try {
    const stored = JSON.parse(localStorage.getItem(LEGACY_PARTY_STORAGE_KEY));
    return Array.isArray(stored) ? stored.filter(member => member && typeof member === 'object') : [];
  } catch (error) {
    return [];
  }
}

function playerWithId(player) {
  if (!player.id) player.id = newId('j');
  if (!Array.isArray(player.cartes)) player.cartes = [];
  return player;
}

function normalizedPlayers(players) {
  return Array.isArray(players) ? players.filter(player => player && typeof player === 'object').map(playerWithId) : [];
}

function normalizedCampaign(campaign) {
  return {
    id: campaign.id || newId('c'), nom: String(campaign.nom || DEFAULT_CAMPAIGN_NAME),
    pnjs: Array.isArray(campaign.pnjs) ? campaign.pnjs : [], pjs: normalizedPlayers(campaign.pjs),
    calendrier: campaign.calendrier || null
  };
}

function firstCampaignFor(character) {
  const campaign = blankCampaign(DEFAULT_CAMPAIGN_NAME);
  campaign.calendrier = legacyCalendarOf(character);
  return campaign;
}

function takeLegacyPartyInto(campaign) {
  if (!campaign.pjs.length) campaign.pjs = normalizedPlayers(legacyParty());
}

function load(saved, character) {
  const data = saved && saved.data;
  const list = data && Array.isArray(data.liste) ? data.liste.map(normalizedCampaign) : [];
  if (!list.length) list.push(firstCampaignFor(character));
  const savedCurrentId = data && data.cur;
  const currentId = list.some(campaign => campaign.id === savedCurrentId) ? savedCurrentId : list[0].id;
  if (!(data && data.groupeRepris)) takeLegacyPartyInto(list.find(campaign => campaign.id === currentId));
  campaignState = { liste: list, cur: currentId, groupeRepris: true };
}

function loadFromActiveCharacter() {
  const character = Persos.current();
  const saved = character && character[CAMPAIGNS_PART];
  const legacyPartyNotTakenYet = !(saved && saved.data && saved.data.groupeRepris);
  load(saved, character);
  if (legacyPartyNotTakenYet) save();
}

function payload() {
  return { version: 1, type: 'campagnes-dnd-5e', data: campaignState };
}

function save() {
  if (!isGameMasterActive()) return;
  Persos.edit(character => { character[CAMPAIGNS_PART] = payload(); });
}

function current() {
  return campaignState.liste.find(campaign => campaign.id === campaignState.cur) || campaignState.liste[0];
}

function select(campaignId) {
  if (!campaignState.liste.some(campaign => campaign.id === campaignId)) return;
  campaignState.cur = campaignId;
  save();
}

function create(name) {
  const campaign = blankCampaign(name || DEFAULT_CAMPAIGN_NAME);
  campaignState.liste.push(campaign);
  campaignState.cur = campaign.id;
  save();
  return campaign;
}

function remove(campaignId) {
  campaignState.liste = campaignState.liste.filter(campaign => campaign.id !== campaignId);
  if (!campaignState.liste.length) campaignState.liste.push(blankCampaign(DEFAULT_CAMPAIGN_NAME));
  if (campaignState.cur === campaignId) campaignState.cur = campaignState.liste[0].id;
  save();
}

function players() {
  loadFromActiveCharacter();
  return current().pjs;
}

function setPlayers(list) {
  loadFromActiveCharacter();
  current().pjs = normalizedPlayers(list);
  save();
}

function askNameAndCreate() {
  const name = prompt('Nom de la nouvelle campagne ?', '');
  if (name === null) return null;
  return create(name.trim() || DEFAULT_CAMPAIGN_NAME);
}

function pickerOptionsHtml() {
  return campaignState.liste.map(campaign => `<option value="${campaign.id}"${campaign.id === campaignState.cur ? ' selected' : ''}>${escapeHtml(campaign.nom)}</option>`).join('');
}

function renderPicker(mount, onChange) {
  mount.innerHTML = `<label class="camp-pick">Campagne <select>${pickerOptionsHtml()}</select></label><button type="button" class="camp-new">+ Nouvelle campagne</button>`;
  mount.querySelector('select').onchange = event => { select(event.target.value); onChange(); };
  mount.querySelector('.camp-new').onclick = () => { if (askNameAndCreate()) onChange(); };
}

window.Campagnes = {
  load, loadFromActiveCharacter, payload, players, setPlayers, save, current, select, create, remove, renderPicker, newId,
  all: () => campaignState.liste,
  PART: CAMPAIGNS_PART
};
})();
