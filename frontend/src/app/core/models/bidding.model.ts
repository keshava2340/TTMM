export interface PortalControl {
  id?: number;
  control_name?: string;
  day: number;
  current_scene: number;
  current_startup: number | null;
  allow_bids: boolean;
  force_reload?: boolean;
  required_bidding_amount: number;
  total_bid: number;
}
