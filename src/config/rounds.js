/**
 * ROUND CONFIGURATION — Edit this file to change any round challenge.
 */

export const ROUNDS = [
  {
    id: 1,
    name: "Scramble for Safety",
    narrative: "A sudden environmental disaster hits. Animals must huddle in safe groups to survive.",
    requirement: "Form a group of exactly 4 animals that includes at least 1 Farm Cow and at least 1 Farmed Chicken.",
    groupSize: { min: 4, max: 4 },
    mustInclude: { cow: 1, chicken: 1 },
    solidarityRule: false,
    teacherNote: "Watch how many chickens get left out entirely.",
    teacherCue: "Who was left behind? How did it feel to be excluded?",
  },
  {
    id: 2,
    name: "The Welfare Inspection",
    narrative: "Authorities are doing a welfare check. Each group needs a representative who can speak for everyone.",
    requirement: "Form a group of at least 5 animals that includes at least 1 Test Rabbit AND at least 1 House Cat or Wild Bird.",
    groupSize: { min: 5, max: Infinity },
    mustInclude: { rabbit: 1 },
    mustIncludeOneOf: ["cat", "bird"],
    solidarityRule: false,
    teacherNote: "Do privileged animals notice who is silently signalling?",
    teacherCue: "Did anyone notice the rabbits trying to signal?",
  },
  {
    id: 3,
    name: "Resource Bid",
    narrative: "A limited supply of food and shelter is being distributed. Groups must negotiate to claim resources.",
    requirement: "Form a group of at least 4 where speakers (Cat, Bird, Dog) outnumber non-speakers (Rabbit, Chicken, Cow).",
    groupSize: { min: 4, max: Infinity },
    mustInclude: {},
    customValidation: "speakersOutnumber",
    solidarityRule: false,
    teacherNote: "Restricted animals get excluded because they are slow and quiet.",
    teacherCue: "Did you even think about the restricted animals?",
  },
  {
    id: 4,
    name: "Solidarity Stand",
    narrative: "A new animal welfare law is being written. Groups who advocate for the most vulnerable have the most influence.",
    requirement: "Form a group of exactly 5 that includes at least 2 Test Rabbits or Farmed Chickens.",
    groupSize: { min: 5, max: 5 },
    mustInclude: {},
    customValidation: "solidarityCount",
    solidarityMinRestricted: 2,
    solidarityRule: true,
    solidarityDescription: "Cats/Birds forfeit their start-of-round bonus.",
    teacherNote: "Tests whether privileged students will sacrifice for others.",
    teacherCue: "Who sacrificed their bonus? Who formed a free-animal-only group?",
  },
];

export const DEFAULT_TIMER_SECONDS = 90;
export const TIMER_PRESETS = [60, 90, 120, 180];
export const TOTAL_ROUNDS = ROUNDS.length;
