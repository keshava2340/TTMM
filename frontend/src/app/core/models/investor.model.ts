export interface Investor {
  name: string;
  image?: string | null;
}

export interface Bid {
  id: number;
  investor_name?: string;
  startup_name?: string;
  previous_amount?: number;
  new_amount: number;
  amount_change?: number;
  action?: string;
  timestamp?: string;
  time_ago?: string;
}
