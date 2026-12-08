import { Component, computed, inject, signal } from '@angular/core';
import { CampusEvent } from '../campus-event';
import { EventApi } from '../event-api';
import { EventCard } from '../event-card/event-card';
import { EventSummary } from '../event-summary/event-summary';

type SortBy = 'date' | 'title';

@Component({
  imports: [EventCard, EventSummary],
  selector: 'app-event-list',
  styleUrl: './event-list.css',
  templateUrl: './event-list.html',
})
export class EventList {
  private api = inject(EventApi);

  events = signal<CampusEvent[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  search = signal('');
  sortBy = signal<SortBy>('date');

  // Filter by search, then sort a COPY of the filtered array.
  visibleEvents = computed(() => {
    const q = this.search().toLowerCase();
    const sortBy = this.sortBy();
    const filtered = this.events().filter((e) => e.title.toLowerCase().includes(q));
    return [...filtered].sort((a, b) =>
      sortBy === 'title' ? a.title.localeCompare(b.title) : a.date.localeCompare(b.date),
    );
  });

  // An event is upcoming if its start time is now or later (date AND time are compared).
  upcomingEvents = computed(() =>
    this.visibleEvents().filter((e) => new Date(e.date).getTime() >= Date.now()),
  );

  pastEvents = computed(() =>
    this.visibleEvents().filter((e) => new Date(e.date).getTime() < Date.now()),
  );

  constructor() {
    this.api.getAll().subscribe({
      next: (events) => {
        this.events.set(events);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load events. Is the server running?');
        this.loading.set(false);
      },
    });
  }

  onSortChange(value: string) {
    this.sortBy.set(value as SortBy);
  }
}
