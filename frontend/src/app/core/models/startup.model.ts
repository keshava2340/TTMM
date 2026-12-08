export interface Startup {
  id: number;
  name: string;
  day: number;
  image?: string | null;
  ppt?: string | null;
  bid_overview?: string;
  total_bid: number;
  is_funded?: boolean;
}
export interface Startup {
  id: number;
  name: string;
  day: number;
  image?: string | null;
  ppt?: string | null;
  bid_overview?: string;
  total_bid: number;
  is_funded?: boolean;
  status: 'REGISTERED' | 'ON_STAGE' | 'COMPLETED';
}