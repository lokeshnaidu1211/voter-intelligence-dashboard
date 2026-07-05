export interface Voter {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  pollingSector: string; // e.g., "Ward 1 - Downtown", "Ward 2 - Riverside", etc.
  partyAffiliation: 'Progressive' | 'Conservative' | 'Centrist' | 'Green' | 'Independent';
  votingHistory: string[]; // e.g., ["2020 General", "2022 Midterm", "2024 General"]
  turnoutProbability: number; // 0 to 100 (%)
  supportScore: number; // 1 (Strong Opponent) to 5 (Strong Supporter)
  canvassStatus: 'Strong Supporter' | 'Leaning Supporter' | 'Undecided' | 'Leaning Opponent' | 'Strong Opponent' | 'Unreached';
  phone: string;
  email: string;
  notes: string;
  issuesOfInterest: string[]; // e.g., ["Economy", "Education", "Healthcare", "Infrastructure", "Environment"]
  lastContacted?: string; // ISO date string
}

export interface CanvassLog {
  id: string;
  voterId: string;
  date: string;
  canvasserName: string;
  contactMethod: 'In-Person' | 'Phone' | 'Email' | 'SMS';
  previousStatus: string;
  newStatus: string;
  notes: string;
}

export interface SectorMetric {
  name: string; // e.g., "Ward 1"
  totalVoters: number;
  unreachedCount: number;
  supportedCount: number; // Strong + Leaning
  opposedCount: number; // Strong + Leaning
  undecidedCount: number;
  averageTurnout: number; // percentage
  partyBreakdown: {
    Progressive: number;
    Conservative: number;
    Centrist: number;
    Green: number;
    Independent: number;
  };
  coordinates: { x: number; y: number }; // For canvas mapping
}
