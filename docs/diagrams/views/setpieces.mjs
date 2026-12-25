// Set pieces. They point at model elements; what each outage affects is in model/lenses.json.
const plates = () => [
  {
    id: 'plug', plate: 33, scope: 'Pull the plug', type: 'plug', parent: 'containers',
    title: 'Take a service away and see what still works',
    question: 'What happens when an outside service is down?',
    externals: [['ext.usehost', 'Encoder files'], ['ext.gemini', 'Gemini'], ['ext.firestore', 'Firestore'], ['ext.fireauth', 'Firebase sign-in'], ['ext.gmail', 'Gmail'], ['ext.web3forms', 'Web3Forms'], ['ext.watson', 'IBM chat'], ['ext.vercel', 'Vercel']],
    parts: [['page.landing', 'Landing page'], ['page.login', 'Sign in'], ['api.upload', 'Read resumes'], ['api.quickrank', 'Rank'], ['api.analysis', 'Explain matches'], ['api.optimize', 'Tidy job text'], ['api.analyze', 'One-call analysis'], ['page.dashboard', 'Dashboard'], ['page.results', 'Results'], ['page.history', 'History'], ['page.analytics', 'Analytics'], ['api.notify', 'Summary email'], ['page.contact', 'Contact form'], ['ui.chat', 'Chat launcher']],
  },
  {
    id: 'exploded', plate: 34, scope: 'Exploded', type: 'exploded', parent: 'containers',
    title: 'Four floors: people, screens, server routes and services',
    question: 'How do the layers stack?',
    // Each item names its column, so a line that skips a floor passes an empty place.
    floors: [
      ['People', [['person.visitor', 'Visitor', 0], ['person.recruiter', 'Recruiter', 2], ['person.candidate', 'Candidate (no access)', 4]]],
      ['Browser', [['page.login', 'Sign in', 0], ['page.dashboard', 'Dashboard', 2], ['page.results', 'Results', 4], ['page.history', 'History', 5]]],
      ['Server', [['api.upload', 'Read resumes', 1], ['api.quickrank', 'Rank', 2], ['api.analysis', 'Explain', 3], ['api.notify', 'Email', 4]]],
      ['Services', [['ext.fireauth', 'Sign-in', 0], ['ext.usehost', 'Encoder files', 2], ['ext.gemini', 'Gemini', 3], ['ext.gmail', 'Gmail', 4], ['store.history', 'Saved runs', 5]]],
    ],
    // [floor, item] to [floor, item]
    links: [[0, 1, 1, 1], [1, 0, 3, 0], [1, 1, 2, 0], [1, 1, 2, 1], [1, 2, 2, 2], [1, 2, 2, 3], [1, 2, 3, 4, -58], [1, 3, 3, 4], [2, 1, 3, 1], [2, 2, 3, 2], [2, 3, 3, 3]],
  },
  {
    id: 'one-resume', plate: 35, scope: 'One resume', type: 'resume', parent: 'heartbeat',
    title: 'One resume changes form four times before anyone reads a reason',
    question: 'What happens to a single resume?',
    stations: [
      ['page.dashboard', 'A PDF', 'Dropped onto the dashboard', 'At least three are needed to rank'],
      ['api.upload', 'Plain text', 'The server reads the PDF', 'The PDF itself is not kept'],
      ['rule.similarity', 'A number', 'Compared with the job text', 'This number alone sets the order'],
      ['store.session', 'A place', 'Ranked, held in the tab', 'No reasons yet'],
      ['ext.gemini', 'An excerpt', 'Sent for explaining', 'The order does not change'],
      ['store.history', 'A saved row', 'Kept with its run', 'Up to 2,000 characters of text'],
    ],
  },
  {
    id: 'order', plate: 36, scope: 'The order holds', type: 'order', parent: 'heartbeat',
    title: 'Take the model away and the order stays',
    question: 'What can the language model change?',
    nodes: [['rule.similarity', 0, 60, 300, 90, { name: 'Similarity', sub: '' }], ['ext.gemini', 0, 360, 300, 90, { name: 'Gemini', sub: '' }]],
    ledger: { x: 520, y: 90, w: 520 },
  },
];

export default plates;
