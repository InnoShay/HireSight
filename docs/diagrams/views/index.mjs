import core from './core.mjs';
import essential from './essential.mjs';
import flows from './flows.mjs';
import tables from './tables.mjs';
import product from './product.mjs';
import setpieces from './setpieces.mjs';

// Living plates. A list is an order that really happens; `unordered` marks independent traffic, which is never numbered.
// Structure (the domain model) and tables stay still.
const steps = (...ids) => ids.map((id) => [id, '']);
const living = {
  overview: { play: steps('page.dashboard->api.quickrank', 'api.quickrank->page.dashboard', 'page.dashboard->store.session', 'store.session->page.results', 'page.results->api.analysis', 'api.analysis->ext.gemini', 'api.analysis->page.results', 'page.results->store.history', 'page.results->api.notify', 'api.notify->ext.gmail') },
  delivery: { play: steps('system.repo->ext.vercel', 'ext.vercel->app.web', 'ext.vercel->app.server'), unordered: true },
  data: { play: steps('page.dashboard->store.session', 'store.session->page.results', 'page.results->store.history', 'page.history->store.history') },
  dataflow: { play: steps('person.recruiter->app.web', 'app.web->app.server', 'app.server->ext.gemini', 'app.web->ext.firestore', 'app.server->ext.gmail') },
  failure: { play: steps('page.results->api.analysis', 'api.analysis->ext.gemini', 'page.results->store.history', 'page.results->api.notify', 'api.notify->ext.gmail') },
  'states-run': { play: steps('state.file.uploading->state.file.done', 'state.run.ranked->state.run.explaining', 'state.run.explaining->state.run.complete', 'state.file.uploading->state.file.error', 'state.run.explaining->state.run.basic'), unordered: true },
  context: { play: steps('person.recruiter->system.hiresight', 'system.hiresight->ext.fireauth', 'system.hiresight->ext.usehost', 'system.hiresight->ext.gemini', 'system.hiresight->ext.firestore', 'system.hiresight->ext.gmail'), unordered: true },
  'components-web': { play: steps('ui.guard->ext.fireauth', 'ui.sidebar->store.users', 'ui.theme->store.local', 'ui.typing->store.local', 'ui.chat->ext.watson'), unordered: true },
  scoring: { play: steps('api.quickrank->rule.duplicate', 'api.quickrank->rule.similarity'), unordered: true },
};
const alive = (v) => (v.type === 'seq' ? { ...v, play: v.messages.flatMap((m, i) => (m[3] === 'error' ? [] : [[`m${i}`, '', m[3] || 'request']])) } : { ...v, ...living[v.id] });

// Plate 0: every other plate on one sheet (drawn by src/canvas.js).
const canvas = { id: 'canvas', plate: 0, scope: 'The whole atlas', type: 'canvas', title: 'Every plate on one sheet, from districts down to each box’s detail', question: 'Where does everything sit? Scroll to come closer; click a plate to fly to it, again to step inside.' };

const plates = () => [canvas, ...core, ...essential, ...flows, ...tables, ...product, ...setpieces()].map(alive).sort((a, b) => a.plate - b.plate);
export default plates;
