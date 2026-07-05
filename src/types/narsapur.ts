export interface CandidateVotes {
  ARRA_GOLLA_MURLIDHAR_YADAV: number;
  K_NARSIMHULU: number;
  AAVULA_RAJI_REDDY: number;
  VAKITI_SUNITHA_LAXMA_REDDY: number;
  AGAMAIAH_GOURIGARI: number;
  JANAPATI_NARSIMLU: number;
  CHEKURTHI_LAXMA_REDDY: number;
  DODLA_NARAYAN_REDDY: number;
  PILLUTLA_LAKSHMI: number;
  BIDIMATTA_LAXMI: number;
  E_MADHAVI: number;
}

export interface PollingStationMetadata {
  boothNo: number;
  stationName: string;
  village: string;
  mandal: string;
  latitude: number | null;
  longitude: number | null;
  mapsLink: string;
  district: string;
}

export interface BoothResult extends PollingStationMetadata {
  votes: CandidateVotes;
  totalValidVotes: number;
  rejectedVotes: number;
  nota: number;
  totalVotesCast: number;
  tenderedVotes: number;
  winner: string;
  winnerVotes: number;
  runnerUp: string;
  runnerUpVotes: number;
  margin: number;
}

export interface MandalSummary {
  name: string;
  totalBooths: number;
  totalValidVotes: number;
  totalVotesCast: number;
  nota: number;
  votes: Record<string, number>;
  winner: string;
  winnerVotes: number;
  runnerUp: string;
  runnerUpVotes: number;
  margin: number;
}
