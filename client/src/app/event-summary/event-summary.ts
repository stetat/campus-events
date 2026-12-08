import { Component, computed, input } from '@angular/core';
import { CampusEvent } from '../campus-event';

@Component({
  selector: 'app-event-summary',
  imports: [],
  templateUrl: './event-summary.html',
  styleUrl: './event-summary.css',
})
export class EventSummary {
  events = input.required<CampusEvent[]>();

  count = computed(() => this.events().length);

  totalCapacity = computed(() => this.events().reduce((sum, e) => sum + e.capacity, 0));

  nextUpcomingTitle = computed(() => {
    const now = Date.now();
    const upcoming = this.events()
      .filter((e) => new Date(e.date).getTime() >= now)
      .sort((a, b) => a.date.localeCompare(b.date));
    return upcoming.length > 0 ? upcoming[0].title : null;
  });
}
