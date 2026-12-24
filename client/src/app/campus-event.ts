export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  date: string;
  location: string;
  capacity: number;
}

export type NewCampusEvent = Omit<CampusEvent, 'id'>;
