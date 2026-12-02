/**
 * What people might say for each Memory Echo answer, in Swedish and English.
 *
 * Keys are `${intentSet}.${optionId}` (intentSet = Ask.intents ?? Ask.id). Stems match at the
 * start of a word; phrases match anywhere. Shared sets `any.vague` ("I'll figure it out") and
 * `any.unsure` ("I don't know") are used for those option ids on every question. Concrete answers
 * always win over vague/unsure ones ("I'll sort it out with a dog walker" → dog walker).
 */
export interface Intent {
  stems: string[];
  phrases?: string[];
}

export const intents: Record<string, Intent> = {
  /* Shared */
  'any.vague': {
    stems: ['någonstans', 'somehow'],
    phrases: [
      'löser det', 'löser sig', 'ordnar sig', 'ordnar det', 'går nog', 'fixar det', 'det fixar sig', 'vi får se', 'på något sätt', 'det blir bra',
      'figure it out', 'work it out', 'sort it out', 'it will be fine', "it'll be fine", "we'll see", 'manage somehow', 'deal with it', 'cross that bridge',
      'går över', 'pass by itself', 'sort itself out', 'work out',
    ],
  },
  'any.unsure': {
    stems: ['osäker', 'unsure', 'kanske', 'maybe', 'hmm'],
    phrases: ['vet inte', 'vet jag inte', 'vet vi inte', 'ingen aning', 'inte säker', 'svårt att säga', "don't know", 'dont know', 'no idea', 'not sure', 'hard to say', 'no clue'],
  },

  /* Today — why a dog */
  'why.company': {
    stems: ['sällskap', 'kompis', 'vän', 'ensam', 'company', 'companion', 'friend', 'lonely', 'buddy', 'pal'],
    phrases: ['inte vara ensam', 'bästa vän', 'best friend', 'någon att prata med'],
  },
  'why.family': { stems: ['familj', 'barn', 'ungar', 'kids', 'family', 'children', 'child'], phrases: ['alla tillsammans'] },
  'why.outdoors': {
    stems: ['ute', 'utomhus', 'promenad', 'motion', 'natur', 'skog', 'träna', 'spring', 'jogg', 'vandr', 'aktiv', 'outside', 'outdoor', 'walk', 'exercis', 'nature', 'forest', 'hik', 'active', 'fit'],
    phrases: ['komma ut', 'get out', 'fresh air', 'frisk luft', 'röra på mig', 'more active'],
  },
  'why.comfort': {
    stems: ['tröst', 'trygg', 'stöd', 'närhet', 'mys', 'kärlek', 'kram', 'glädje', 'lugn', 'comfort', 'support', 'love', 'cuddl', 'hug', 'calm', 'joy', 'happ', 'stress'],
    phrases: ['komma hem till', 'väntar när', 'någon som väntar', 'come home to', 'someone waiting', 'waiting when', 'någon att älska', 'må bättre', 'feel better'],
  },

  /* Time & daily commitment */
  'time.help': {
    stems: ['granne', 'grann', 'mamma', 'pappa', 'föräld', 'syster', 'bror', 'vän', 'kompis', 'sambo', 'partner', 'familj', 'hjälp', 'neighbo', 'mum', 'mom', 'dad', 'parent', 'sister', 'brother', 'friend', 'family', 'husband', 'wife', 'help'],
    phrases: ['be om hjälp', 'ask for help'],
  },
  'time.pay': {
    stems: ['hundrastar', 'rastar', 'dagis', 'hunddagis', 'betal', 'anlit', 'walker', 'daycare', 'pay', 'hire', 'sitter'],
    phrases: ['dog walker', 'day care'],
  },
  'time.change': {
    stems: ['arbetstid', 'deltid', 'distans', 'hemifrån', 'jobba hemma', 'schema', 'kortare', 'ändra', 'flex', 'remote', 'part-time', 'part time', 'hours', 'schedule', 'shorter', 'change', 'reduce', 'home office'],
    phrases: ['jobba hemifrån', 'work from home', 'gå ner i tid', 'ta med hunden till jobbet', 'bring the dog to work', 'mindre jobb', 'work less'],
  },

  /* Money */
  'money.covered': {
    stems: ['försäkr', 'sparpeng', 'sparat', 'sparkonto', 'buffert', 'spar', 'insur', 'saving', 'saved', 'buffer', 'covered', 'emergency'],
    phrases: ['hade pengar', 'have money', 'had the money'],
  },
  'money.stretched': {
    stems: ['tuff', 'tänj', 'kredit', 'kämp', 'svår', 'jobbig', 'snål', 'avbetal', 'tough', 'stretch', 'credit', 'struggl', 'hard', 'difficult', 'tight', 'instal'],
    phrases: ['skrapa ihop', 'scrape together', 'dra ner på', 'cut back', 'lösa det ändå'],
  },
  'money.wait': {
    stems: ['vänt', 'avvakt', 'wait', 'later', 'senare'],
    phrases: ['vänta och se', 'see if', 'skjuta upp', 'put it off', 'postpone'],
  },
  'money.help': { stems: ['låna', 'lån', 'familj', 'föräld', 'mamma', 'pappa', 'borrow', 'loan', 'family', 'parent'] },

  /* Life changes */
  'life.rearrange': {
    stems: ['ändr', 'rutin', 'vardag', 'anpass', 'planer', 'omorganis', 'change', 'adjust', 'routine', 'rearrang', 'plan', 'adapt', 'schedule', 'reorgan'],
    phrases: ['nya rutiner', 'new routine', 'runt hunden', 'around the dog', 'ta med hunden', 'take the dog'],
  },
  'life.help': {
    stems: ['hjälp', 'familj', 'vänner', 'vän', 'granne', 'nätverk', 'help', 'family', 'friend', 'neighbo', 'network', 'support', 'ringa', 'call'],
  },
  'life.doubt': {
    stems: ['tvivl', 'lämna', 'omplacer', 'orka', 'ge upp', 'doubt', 'give up', 'rehome', 'worried', 'orolig'],
    phrases: ['inte säker på att det', 'skulle inte gå', 'not sure it would', "wouldn't work", 'ge bort', 'give away', 'lämna bort', 'klara det', 'keep going'],
  },

  /* Health & ageing */
  'health.money': {
    stems: ['buffert', 'spar', 'försäkr', 'pengar', 'veterinär', 'medicin', 'savings', 'save', 'insur', 'money', 'vet', 'medic', 'budget'],
  },
  'health.time': {
    stems: ['tid', 'lugn', 'sakta', 'kortare', 'tempo', 'hemma', 'time', 'slow', 'gentle', 'shorter', 'pace', 'home', 'calm'],
    phrases: ['mer tid', 'more time'],
  },
  'health.help': { stems: ['hjälp', 'familj', 'vän', 'granne', 'någon', 'help', 'family', 'friend', 'neighbo', 'someone'] },

  /* Behaviour & feelings */
  'behavior.train': {
    stems: ['träna', 'träning', 'öva', 'steg', 'belön', 'godis', 'tålamod', 'train', 'practi', 'step', 'reward', 'treat', 'patien'],
    phrases: ['små steg', 'small steps', 'lite i taget', 'little by little'],
  },
  'behavior.pro': {
    stems: ['instruktör', 'hundinstruktör', 'hundtränare', 'hundpsykolog', 'tränare', 'beteende', 'expert', 'kurs', 'veterinär', 'proffs', 'trainer', 'behaviour', 'behavior', 'course', 'professional', 'vet'],
    phrases: ['ta hjälp', 'get help', 'hundstallet'],
  },
  'behavior.adapt': {
    stems: ['anpass', 'undvik', 'lugn', 'andra vägar', 'avstånd', 'hemma', 'adapt', 'avoid', 'quiet', 'distance', 'calm', 'routes'],
    phrases: ['andra tider', 'other times', 'ändra vardagen', 'change our days', 'ge utrymme', 'give space'],
  },

  /* Back to today — one thing in place */
  'wish.buffer': { stems: ['buffert', 'spar', 'pengar', 'ekonomi', 'budget', 'försäkr', 'buffer', 'saving', 'money', 'insur'] },
  'wish.people': { stems: ['hjälp', 'familj', 'vän', 'granne', 'nätverk', 'någon', 'help', 'family', 'friend', 'neighbo', 'network', 'someone'] },
  'wish.plan': { stems: ['plan', 'rutin', 'vardag', 'schema', 'routine', 'schedule', 'everyday'] },
  'wish.wait': { stems: ['vänt', 'avvakt', 'tålamod', 'wait', 'patien', 'later'], phrases: ['inte än', 'not yet', 'när livet', 'when life'] },
};
