import { Voter, CanvassLog, SectorMetric } from '../types';

export const INITIAL_SECTORS: SectorMetric[] = [
  {
    name: "Ward 1 - Downtown",
    totalVoters: 185,
    unreachedCount: 110,
    supportedCount: 45,
    opposedCount: 15,
    undecidedCount: 15,
    averageTurnout: 62,
    partyBreakdown: { Progressive: 75, Conservative: 25, Centrist: 40, Green: 20, Independent: 25 },
    coordinates: { x: 150, y: 150 }
  },
  {
    name: "Ward 2 - Riverside",
    totalVoters: 220,
    unreachedCount: 140,
    supportedCount: 35,
    opposedCount: 30,
    undecidedCount: 15,
    averageTurnout: 74,
    partyBreakdown: { Progressive: 40, Conservative: 85, Centrist: 55, Green: 10, Independent: 30 },
    coordinates: { x: 380, y: 160 }
  },
  {
    name: "Ward 3 - Oakridge",
    totalVoters: 190,
    unreachedCount: 120,
    supportedCount: 42,
    opposedCount: 18,
    undecidedCount: 10,
    averageTurnout: 68,
    partyBreakdown: { Progressive: 60, Conservative: 40, Centrist: 50, Green: 15, Independent: 25 },
    coordinates: { x: 250, y: 280 }
  },
  {
    name: "Ward 4 - University Heights",
    totalVoters: 250,
    unreachedCount: 160,
    supportedCount: 65,
    opposedCount: 10,
    undecidedCount: 15,
    averageTurnout: 48,
    partyBreakdown: { Progressive: 130, Conservative: 15, Centrist: 35, Green: 50, Independent: 20 },
    coordinates: { x: 180, y: 400 }
  },
  {
    name: "Ward 5 - Industrial Park",
    totalVoters: 145,
    unreachedCount: 95,
    supportedCount: 25,
    opposedCount: 15,
    undecidedCount: 10,
    averageTurnout: 55,
    partyBreakdown: { Progressive: 45, Conservative: 30, Centrist: 45, Green: 5, Independent: 20 },
    coordinates: { x: 400, y: 350 }
  }
];

export const INITIAL_VOTERS: Voter[] = [
  {
    id: "VTR-1001",
    name: "Eleanor Vance",
    age: 64,
    gender: "Female",
    address: "742 Evergreen Terrace, Riverside",
    pollingSector: "Ward 2 - Riverside",
    partyAffiliation: "Conservative",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General"],
    turnoutProbability: 95,
    supportScore: 5,
    canvassStatus: "Strong Supporter",
    phone: "+1 (555) 123-4567",
    email: "e.vance@riversidemail.org",
    notes: "Active community member. Highly concerned about local business taxes and safety. Wants regular newsletters.",
    issuesOfInterest: ["Economy", "Infrastructure", "Healthcare"],
    lastContacted: "2026-05-12T14:30:00Z"
  },
  {
    id: "VTR-1002",
    name: "Liam O'Connor",
    age: 22,
    gender: "Male",
    address: "1208 College Way, University Heights",
    pollingSector: "Ward 4 - University Heights",
    partyAffiliation: "Green",
    votingHistory: ["2024 General"],
    turnoutProbability: 60,
    supportScore: 4,
    canvassStatus: "Leaning Supporter",
    phone: "+1 (555) 234-5678",
    email: "liam.oconnor@edu.net",
    notes: "Student organizer. Advocates for bike-lanes expansion and climate initiatives. Friendly, but busy.",
    issuesOfInterest: ["Environment", "Education", "Infrastructure"],
    lastContacted: "2026-06-02T10:15:00Z"
  },
  {
    id: "VTR-1003",
    name: "Sophia Martinez",
    age: 38,
    gender: "Female",
    address: "415 Main St, Apt 4B, Downtown",
    pollingSector: "Ward 1 - Downtown",
    partyAffiliation: "Progressive",
    votingHistory: ["2020 General", "2024 General"],
    turnoutProbability: 75,
    supportScore: 5,
    canvassStatus: "Strong Supporter",
    phone: "+1 (555) 345-6789",
    email: "smartinez@downtownlaw.com",
    notes: "Passionate about affordable housing. Offered to place a campaign sign on her balcony.",
    issuesOfInterest: ["Economy", "Infrastructure", "Education"],
    lastContacted: "2026-05-20T17:45:00Z"
  },
  {
    id: "VTR-1004",
    name: "Marcus Sterling",
    age: 51,
    gender: "Male",
    address: "889 Oakridge Drive, Oakridge",
    pollingSector: "Ward 3 - Oakridge",
    partyAffiliation: "Centrist",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General"],
    turnoutProbability: 85,
    supportScore: 3,
    canvassStatus: "Undecided",
    phone: "+1 (555) 456-7890",
    email: "m.sterling@oakridgefirm.com",
    notes: "Skeptical of tax policies. Friendly but undecided on candidate's stance on education funding. Needs follow up.",
    issuesOfInterest: ["Education", "Economy", "Healthcare"],
    lastContacted: "2026-06-10T11:20:00Z"
  },
  {
    id: "VTR-1005",
    name: "Sarah Jenkins",
    age: 45,
    gender: "Female",
    address: "302 Industrial Blvd, Industrial Park",
    pollingSector: "Ward 5 - Industrial Park",
    partyAffiliation: "Independent",
    votingHistory: ["2024 General"],
    turnoutProbability: 50,
    supportScore: 2,
    canvassStatus: "Leaning Opponent",
    phone: "+1 (555) 567-8901",
    email: "sarahj_worker@gmail.com",
    notes: "Hardworking single mom. Worries about childcare benefits and transit availability. Distrustful of politicians.",
    issuesOfInterest: ["Healthcare", "Economy", "Infrastructure"],
    lastContacted: "2026-06-14T09:40:00Z"
  },
  {
    id: "VTR-1006",
    name: "James Chen",
    age: 72,
    gender: "Male",
    address: "512 Pinecrest Ave, Riverside",
    pollingSector: "Ward 2 - Riverside",
    partyAffiliation: "Conservative",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General", "2025 Local"],
    turnoutProbability: 98,
    supportScore: 1,
    canvassStatus: "Strong Opponent",
    phone: "+1 (555) 678-9012",
    email: "jchen_senior@riversidemail.org",
    notes: "Vehemently opposes our land development and tax proposals. Told canvasser not to call again.",
    issuesOfInterest: ["Economy", "Healthcare"],
    lastContacted: "2026-04-28T15:10:00Z"
  },
  {
    id: "VTR-1007",
    name: "Amira Yusuf",
    age: 29,
    gender: "Female",
    address: "105 University Blvd, University Heights",
    pollingSector: "Ward 4 - University Heights",
    partyAffiliation: "Progressive",
    votingHistory: ["2022 Midterm", "2024 General"],
    turnoutProbability: 70,
    supportScore: 4,
    canvassStatus: "Leaning Supporter",
    phone: "+1 (555) 789-0123",
    email: "amira.yusuf@uhmail.org",
    notes: "Supports progressive educational reforms and climate actions. Will help distribute flyers at university.",
    issuesOfInterest: ["Education", "Environment", "Infrastructure"],
    lastContacted: "2026-06-18T13:05:00Z"
  },
  {
    id: "VTR-1008",
    name: "Robert Novak",
    age: 58,
    gender: "Male",
    address: "14 Elm St, Downtown",
    pollingSector: "Ward 1 - Downtown",
    partyAffiliation: "Centrist",
    votingHistory: ["2020 General", "2024 General"],
    turnoutProbability: 80,
    supportScore: 3,
    canvassStatus: "Undecided",
    phone: "+1 (555) 890-1234",
    email: "rnovak_dt@gmail.com",
    notes: "Concerned about urban congestion and pedestrian-only zone expansions downtown.",
    issuesOfInterest: ["Infrastructure", "Economy"],
    lastContacted: "2026-05-30T16:20:00Z"
  },
  {
    id: "VTR-1009",
    name: "Chloe Bourgeois",
    age: 31,
    gender: "Female",
    address: "650 Maple Blvd, Oakridge",
    pollingSector: "Ward 3 - Oakridge",
    partyAffiliation: "Independent",
    votingHistory: [],
    turnoutProbability: 35,
    supportScore: 3,
    canvassStatus: "Unreached",
    phone: "+1 (555) 901-2345",
    email: "chloeb_design@outlook.com",
    notes: "Has never voted before. Unaware of key candidates. Needs basic introductory material.",
    issuesOfInterest: ["Education", "Environment"],
    lastContacted: undefined
  },
  {
    id: "VTR-1010",
    name: "David Kowalski",
    age: 47,
    gender: "Male",
    address: "19 Quarry Lane, Industrial Park",
    pollingSector: "Ward 5 - Industrial Park",
    partyAffiliation: "Conservative",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General"],
    turnoutProbability: 90,
    supportScore: 2,
    canvassStatus: "Leaning Opponent",
    phone: "+1 (555) 012-3456",
    email: "dkowalski_ind@industrialmail.com",
    notes: "Strong union worker. Main concern is factory modernization grants. Leans toward rival party.",
    issuesOfInterest: ["Economy", "Healthcare"],
    lastContacted: "2026-06-05T08:15:00Z"
  },
  {
    id: "VTR-1011",
    name: "Isabella Rossi",
    age: 26,
    gender: "Female",
    address: "14 University Way, University Heights",
    pollingSector: "Ward 4 - University Heights",
    partyAffiliation: "Progressive",
    votingHistory: ["2024 General"],
    turnoutProbability: 65,
    supportScore: 5,
    canvassStatus: "Strong Supporter",
    phone: "+1 (555) 111-2222",
    email: "i.rossi@universitymail.edu",
    notes: "Wants student debt forgiveness and robust green initiatives. Enthusiastic supporter.",
    issuesOfInterest: ["Environment", "Education"],
    lastContacted: "2026-06-20T11:00:00Z"
  },
  {
    id: "VTR-1012",
    name: "Arthur Pendelton",
    age: 81,
    gender: "Male",
    address: "102 Shady Grove, Riverside",
    pollingSector: "Ward 2 - Riverside",
    partyAffiliation: "Conservative",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General", "2025 Local"],
    turnoutProbability: 99,
    supportScore: 4,
    canvassStatus: "Leaning Supporter",
    phone: "+1 (555) 222-3333",
    email: "arthur.p@riversideseniors.com",
    notes: "Concerned with pension security, local clinic funding, and neighborhood policing.",
    issuesOfInterest: ["Healthcare", "Economy", "Education"],
    lastContacted: "2026-06-22T14:15:00Z"
  },
  {
    id: "VTR-1013",
    name: "Elena Rostova",
    age: 34,
    gender: "Female",
    address: "411 Oakridge Dr, Oakridge",
    pollingSector: "Ward 3 - Oakridge",
    partyAffiliation: "Centrist",
    votingHistory: ["2020 General", "2024 General"],
    turnoutProbability: 80,
    supportScore: 3,
    canvassStatus: "Undecided",
    phone: "+1 (555) 333-4444",
    email: "elena.rostova@oakridgecorp.com",
    notes: "Parent of two. Primary focus is school bus safety and elementary curriculum. Neutral stance on candidates.",
    issuesOfInterest: ["Education", "Infrastructure"],
    lastContacted: undefined
  },
  {
    id: "VTR-1014",
    name: "Michael Vander",
    age: 55,
    gender: "Male",
    address: "20 Broadway, Downtown",
    pollingSector: "Ward 1 - Downtown",
    partyAffiliation: "Independent",
    votingHistory: ["2020 General", "2024 General"],
    turnoutProbability: 72,
    supportScore: 3,
    canvassStatus: "Undecided",
    phone: "+1 (555) 444-5555",
    email: "mvander@downtownretail.com",
    notes: "Small grocery owner. Wants cleaner streets and better loading zones. Weighing candidates carefully.",
    issuesOfInterest: ["Economy", "Infrastructure"],
    lastContacted: "2026-05-15T10:30:00Z"
  },
  {
    id: "VTR-1015",
    name: "Tariq Ali",
    age: 41,
    gender: "Male",
    address: "95 Smokestack Lane, Industrial Park",
    pollingSector: "Ward 5 - Industrial Park",
    partyAffiliation: "Progressive",
    votingHistory: ["2020 General", "2022 Midterm", "2024 General"],
    turnoutProbability: 82,
    supportScore: 4,
    canvassStatus: "Leaning Supporter",
    phone: "+1 (555) 555-6666",
    email: "tariq.ali@industrialrefinery.org",
    notes: "Interested in occupational safety regulations and training credits for blue-collar workers.",
    issuesOfInterest: ["Healthcare", "Economy", "Education"],
    lastContacted: "2026-06-11T16:00:00Z"
  }
];

// Let's populate more mock voters programmatically so that our tables have lots of items (e.g. 50 voters in total)
const FIRST_NAMES = ["James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Elizabeth", "William", "Linda", "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"];
const LAST_NAMES = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"];
const STREETS = ["Oak Rd", "Maple Ave", "Broadway Ave", "Riverside Dr", "College St", "Elm Dr", "Industrial Rd", "Forest Hills Dr", "Canyon Rd", "Bridge Lane"];

const generateRemainingVoters = (): Voter[] => {
  const list = [...INITIAL_VOTERS];
  const countNeeded = 40; // Total 55 voters
  const usedNames = new Set(list.map(v => v.name));

  let voterIdNum = 1016;

  for (let i = 0; i < countNeeded; i++) {
    const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const name = `${fn} ${ln}`;
    if (usedNames.has(name)) {
      continue;
    }
    usedNames.add(name);

    const age = Math.floor(Math.random() * 65) + 18; // 18 to 82
    const gender = Math.random() > 0.52 ? "Female" : (Math.random() > 0.1 ? "Male" : "Other");
    const ward = INITIAL_SECTORS[Math.floor(Math.random() * INITIAL_SECTORS.length)];
    const party = ["Progressive", "Conservative", "Centrist", "Green", "Independent"][Math.floor(Math.random() * 5)] as any;
    
    // Assign sensible support scores based on party
    let supportScore = 3; // default Undecided
    if (party === "Progressive" || party === "Green") {
      supportScore = Math.random() > 0.3 ? (Math.random() > 0.5 ? 5 : 4) : 3;
    } else if (party === "Conservative") {
      supportScore = Math.random() > 0.3 ? (Math.random() > 0.5 ? 1 : 2) : 3;
    } else {
      supportScore = Math.floor(Math.random() * 3) + 2; // 2, 3, 4
    }

    let canvassStatus: any = "Unreached";
    if (Math.random() > 0.4) {
      if (supportScore === 5) canvassStatus = "Strong Supporter";
      else if (supportScore === 4) canvassStatus = "Leaning Supporter";
      else if (supportScore === 3) canvassStatus = "Undecided";
      else if (supportScore === 2) canvassStatus = "Leaning Opponent";
      else canvassStatus = "Strong Opponent";
    }

    const street = STREETS[Math.floor(Math.random() * STREETS.length)];
    const num = Math.floor(Math.random() * 900) + 100;
    const address = `${num} ${street}, ${ward.name.split(" - ")[1]}`;

    const votingHistory: string[] = [];
    if (age > 24 && Math.random() > 0.2) votingHistory.push("2020 General");
    if (age > 22 && Math.random() > 0.3) votingHistory.push("2022 Midterm");
    if (age > 20 && Math.random() > 0.1) votingHistory.push("2024 General");

    const turnoutProbability = Math.floor(Math.random() * 60) + (votingHistory.length * 15); // probability base on history
    const clampedTurnout = Math.min(100, Math.max(10, turnoutProbability));

    const issues = ["Economy", "Education", "Healthcare", "Infrastructure", "Environment", "Safety"];
    const issuesCount = Math.floor(Math.random() * 3) + 1;
    const voterIssues: string[] = [];
    while (voterIssues.length < issuesCount) {
      const issue = issues[Math.floor(Math.random() * issues.length)];
      if (!voterIssues.includes(issue)) voterIssues.push(issue);
    }

    const phone = `+1 (555) ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`;
    const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@votermail.com`;

    const lastContacted = canvassStatus !== "Unreached" 
      ? new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    list.push({
      id: `VTR-${voterIdNum++}`,
      name,
      age,
      gender,
      address,
      pollingSector: ward.name,
      partyAffiliation: party,
      votingHistory,
      turnoutProbability: clampedTurnout,
      supportScore,
      canvassStatus,
      phone,
      email,
      notes: canvassStatus !== "Unreached" ? "Contacted during initial neighborhood sweep. Stated views on key town policies." : "",
      issuesOfInterest: voterIssues,
      lastContacted
    });
  }

  return list;
};

export const FULL_MOCK_VOTERS = generateRemainingVoters();

export const INITIAL_LOGS: CanvassLog[] = [
  {
    id: "LOG-5001",
    voterId: "VTR-1001",
    date: "2026-05-12T14:30:00Z",
    canvasserName: "Alex Mercer",
    contactMethod: "In-Person",
    previousStatus: "Unreached",
    newStatus: "Strong Supporter",
    notes: "Very supportive. Highlighted that her business is thriving because of tax credits we sponsored. Requested garden sign."
  },
  {
    id: "LOG-5002",
    voterId: "VTR-1002",
    date: "2026-06-02T10:15:00Z",
    canvasserName: "Maria Santos",
    contactMethod: "Phone",
    previousStatus: "Unreached",
    newStatus: "Leaning Supporter",
    notes: "Agreed with environmental agenda but expressed concern over the practical timeline. Enthusiastic about the youth vote."
  },
  {
    id: "LOG-5003",
    voterId: "VTR-1004",
    date: "2026-06-10T11:20:00Z",
    canvasserName: "Alex Mercer",
    contactMethod: "In-Person",
    previousStatus: "Unreached",
    newStatus: "Undecided",
    notes: "Wants detailed booklet outlining school construction proposal. Says he's worried about zoning."
  }
];
