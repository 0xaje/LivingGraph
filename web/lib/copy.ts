// Copy used in more than one place. Voice: plain, specific, calm. No emoji, no exclamation marks.
export const proves = [
  'The exact revision the run read',
  'The method and who authored it',
  'The output, to the thousandth',
  'The block and transaction that recorded it',
];

export const notProves = [
  'That the observations are accurate',
  'Who owns or may license the data',
  'What the number should mean',
  'That no better method exists',
];

export const faqs = [
  {q: 'What does LivingGraph keep on chain?', a: 'Datasets as append-only revisions of integer observations, with an optional unit, source and license per revision. Method definitions with their author and parent. Every recorded run with the revision it read, its output and its runner. Everything is public.'},
  {q: 'Do I need a wallet to look around?', a: 'No. Reading, searching, comparing, replaying and downloading proofs are free and need no wallet. You connect Adena only to publish a dataset, create, compose or fork a method, or record a run.'},
  {q: 'What does it cost to contribute?', a: 'Each contribution is one Gno transaction. On a public network you pay its gas and storage deposit in GNOT, which Adena shows before you sign. LivingGraph adds no fee.'},
  {q: 'What happens when a dataset is corrected?', a: 'The steward publishes a new revision. Earlier revisions stay readable, and every run keeps pointing at the revision it actually read. Composed methods pin an exact revision too.'},
  {q: 'Can I fork someone else’s method?', a: 'Yes, without asking. A fork is a new method with its own author that names its parent. Compare both on the same revision to see exactly how they disagree.'},
  {q: 'What does “match” mean?', a: 'The realm recomputed the run against its pinned revision and got the recorded output to the thousandth. It says the calculation is reproducible, not that the data is right.'},
];

export const recordDoesNotSay = 'A match proves the calculation. It does not prove the readings were taken well, who may license them, or that this statistic is the right one.';
