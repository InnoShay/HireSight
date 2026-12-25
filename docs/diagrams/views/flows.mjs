// The core flows as sequences: lanes are model elements, a message is [from, to, text, type, relation].
const flows = [
  {
    id: 'flow-signin', plate: 14, scope: 'Signing in', type: 'seq',
    title: 'Firebase signs people in, and each private screen waits for its answer',
    question: 'How does someone get in?',
    lanes: ['page.login', 'ext.fireauth', 'store.users', 'ui.loader', 'ui.guard'],
    names: { 'page.login': 'Sign-in page', 'ext.fireauth': 'Firebase sign-in', 'store.users': 'Profiles', 'ui.loader': 'Transition', 'ui.guard': 'Screen guard' },
    messages: [
      ['page.login', 'ext.fireauth', 'email and password, Google or GitHub', 'request', 'page.login->ext.fireauth'],
      ['ext.fireauth', 'page.login', 'signed-in user', 'response'],
      ['page.login', 'store.users', 'profile, the first time', 'write', 'page.login->store.users'],
      ['page.login', 'ui.loader', 'short animation, then the dashboard'],
      ['ui.guard', 'ext.fireauth', 'who is signed in?', 'event', 'ui.guard->ext.fireauth'],
      ['ext.fireauth', 'ui.guard', 'a user, or nobody: back to sign-in', 'response'],
    ],
  },
  {
    id: 'flow-upload', plate: 15, scope: 'Adding documents', type: 'seq',
    title: 'The server turns each PDF into text and hands it straight back',
    question: 'How do documents become text?',
    lanes: ['page.dashboard', 'api.parse', 'api.upload'],
    names: { 'page.dashboard': 'Dashboard', 'api.parse': 'Read the job PDF', 'api.upload': 'Read a resume PDF' },
    messages: [
      ['page.dashboard', 'api.parse', 'job description PDF', 'request', 'page.dashboard->api.parse'],
      ['api.parse', 'page.dashboard', 'its text', 'response'],
      ['page.dashboard', 'api.upload', 'one resume PDF at a time', 'request', 'page.dashboard->api.upload'],
      ['api.upload', 'page.dashboard', 'text and a new id', 'response'],
      ['page.dashboard', 'page.dashboard', 'a file that fails is marked; the others carry on', 'error'],
    ],
  },
  {
    id: 'flow-optimize', plate: 17, scope: 'Tidying the job', type: 'seq',
    title: 'One model call rewrites the job text in place',
    question: 'Can the job text be improved?',
    lanes: ['page.dashboard', 'api.optimize', 'rule.keys', 'ext.gemini'],
    names: { 'page.dashboard': 'Dashboard', 'api.optimize': 'Tidy route', 'rule.keys': 'Key rotation', 'ext.gemini': 'Gemini' },
    messages: [
      ['page.dashboard', 'api.optimize', 'job text', 'request', 'page.dashboard->api.optimize'],
      ['api.optimize', 'rule.keys', 'which key?', 'request', 'api.optimize->rule.keys'],
      ['rule.keys', 'api.optimize', 'the next one', 'response'],
      ['api.optimize', 'ext.gemini', 'prompt', 'request', 'api.optimize->ext.gemini'],
      ['ext.gemini', 'api.optimize', 'tidied text', 'response'],
      ['api.optimize', 'page.dashboard', 'the new text replaces the old', 'response'],
      ['page.dashboard', 'page.dashboard', 'on failure: an alert, text unchanged', 'error'],
    ],
  },
  {
    id: 'flow-explain', plate: 16, scope: 'Explaining', type: 'seq',
    title: 'Explanations arrive after the ranking, then the run is saved and emailed',
    question: 'What happens after the first ranking?',
    lanes: ['page.results', 'api.analysis', 'ext.gemini', 'store.history', 'api.notify', 'ext.gmail'],
    names: { 'page.results': 'Results', 'api.analysis': 'Analysis', 'ext.gemini': 'Gemini', 'store.history': 'History', 'api.notify': 'Notify', 'ext.gmail': 'Gmail' },
    messages: [
      ['page.results', 'api.analysis', 'job and resume texts', 'request', 'page.results->api.analysis'],
      ['api.analysis', 'ext.gemini', 'excerpts', 'request', 'api.analysis->ext.gemini'],
      ['ext.gemini', 'api.analysis', 'skills, reasons', 'response'],
      ['api.analysis', 'page.results', 'per resume', 'response', 'api.analysis->page.results'],
      ['page.results', 'page.results', 'fills the cards', 'request'],
      ['page.results', 'store.history', 'the finished run', 'write', 'page.results->store.history'],
      ['page.results', 'api.notify', 'top five names and scores', 'event', 'page.results->api.notify'],
      ['api.notify', 'ext.gmail', 'HTML email', 'event', 'api.notify->ext.gmail'],
    ],
  },
];

export default flows;
