// Plates generated from the sourced fact tables in model/facts.json. A row's first entry is its element, if any.
import { readFileSync } from 'node:fs';

const facts = JSON.parse(readFileSync(new URL('../model/facts.json', import.meta.url), 'utf8'));
const groups = facts.groups || facts;

const table = (id, group, plate, scope, title, question, columns) => ({
  id, plate, scope, type: 'table', title, question, columns,
  // These list open gaps, so they are left out of the edition for outsiders.
  internal: ['operations', 'quality', 'claims'].includes(id),
  rows: groups[group].map((r) => [r.ref || '', ...r.cells]),
});

const plates = [
  table('rules', 'rules', 37, 'Rules', 'The limits and defaults that decide what a recruiter gets', 'What are the rules behind the screens?', [['Rule', 2.4], ['What happens', 5], ['Where', 2.4]]),
  table('results', 'results', 39, 'Results', 'One analysis feeds the reasons, figures and reports on Results', 'What do the figures, comparison and reports on Results come from?', [['Feature', 2.6], ['What happens', 7.4]]),
  table('behaviour', 'behaviour', 40, 'Behaviour', 'Pages read once and keep their state in the tab', 'What happens in the everyday edge cases?', [['Situation', 3], ['What happens', 7]]),
  table('absent', 'absent', 38, 'Not here', 'Some things a reader may expect do not exist', 'What is not in the product?', [['Expected', 3], ['Answer', 7]]),
  table('api', 'api', 24, 'API', 'Seven POST routes take files or text and answer in JSON', 'What can the server be asked to do?', [['Route', 2.6], ['Takes', 2.4], ['Returns', 2.8], ['On failure', 2.2]]),
  table('integrations', 'integrations', 25, 'Integrations', 'Eight outside services; without the encoder files there is no ranking', 'What is sent out, what comes back, and what if it does not?', [['Service', 2.2], ['Sent', 3], ['Received', 2.5], ['If it fails', 2.3]]),
  table('lifecycle', 'lifecycle', 23, 'Lifecycle', 'The PDF is dropped after reading; its text can live on in a saved run', 'When is each thing created, kept and removed?', [['Data', 1.6], ['Created', 2.3], ['Lives', 3], ['Removed', 3.1]]),
  table('operations', 'operations', 26, 'Operations', 'The product runs with console logs and nothing that watches it', 'What helps when something goes wrong or grows?', [['Concern', 2.6], ['Today', 5.8], ['State', 1.4]]),
  table('quality', 'quality', 27, 'Quality', 'The type check passes; the lint does not, and no test guards the product', 'What protects the code from regressions?', [['Area', 2], ['Today', 6], ['State', 1.4]]),
  table('claims', 'claims', 28, 'Claims', 'The core claim holds; several written claims do not', 'Does the code do what the documents say?', [['Claim', 4.2], ['State', 1.4], ['What the code does', 4.4]]),
  table('decisions', 'decisions', 29, 'Decisions', 'Most design choices are inferred from the code, not written down', 'Why is it built this way?', [['Decision', 3], ['Likely reason', 5], ['Source', 1.6]]),
  table('states-ui', 'screenstates', 31, 'Screen states', 'Screens show loading and empty states while they work and wait', 'What does a screen show while waiting, empty or broken?', [['Screen', 1.8], ['Loading', 2.4], ['Empty', 2.4], ['Error', 3.4]]),
  table('client-state', 'clientstate', 32, 'Client state', 'The browser holds the working session; little outlives the tab', 'What is kept on the device, and for how long?', [['Kept', 3], ['Where', 3], ['For how long', 4]]),
];

export default plates;
