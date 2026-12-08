import { CampusEvent } from './campus-event';

// Shape of the JSON returned by GET /api/stats.
export interface EventStats {
  count: number;
  totalCapacity: number;
  nextEvent: CampusEvent | null; // null when no event is in the future
}
