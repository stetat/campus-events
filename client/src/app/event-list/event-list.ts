import { Component, computed, signal } from '@angular/core';
import { CampusEvent } from '../campus-event';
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
  events = signal<CampusEvent[]>([
    {
      id: 1,
      title: 'Welcome party for Erasmus students',
      description: 'Meet the other exchange students, eat pizza and get your welcome pack.',
      date: '2026-10-15T18:00',
      location: 'Main hall, building A',
      capacity: 120,
    },
    {
      id: 2,
      title: 'Hackathon: apps for the city',
      description: 'Build an app that makes life in Kraków easier.',
      date: '2026-11-07T09:00',
      location: 'Lab 204',
      capacity: 40,
    },
    {
      id: 3,
      title: 'Board game night',
      description: '',
      date: '2026-10-22T19:00',
      location: 'Student club',
      capacity: 30,
    },
    {
      id: 4,
      title: 'Christmas market trip',
      description: 'A guided evening walk through the market on the Main Square.',
      date: '2026-12-05T17:00',
      location: 'Meeting point: main gate',
      capacity: 25,
    },
    {
      id: 5,
      title: 'Intro to Angular workshop',
      description: 'Components, signals and templates in two hours.',
      date: '2026-12-10T14:00',
      location: 'Lab 105',
      capacity: 20,
    },
    {
      id: 6,
      title: 'Career fair',
      description: 'Talk to companies looking for interns and junior developers.',
      date: '2027-01-14T10:00',
      location: 'Sports hall',
      capacity: 300,
    },
    {
      id: 7,
      title: 'Autumn film evening',
      description: '',
      date: '2026-09-30T20:00',
      location: 'Aula, building B',
      capacity: 80,
    },
  ]);

  search = signal('');
  sortBy = signal<SortBy>('date');
  favourites = signal<number[]>([]);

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

  favouriteCount = computed(() => this.favourites().length);

  isFavourite(id: number): boolean {
    return this.favourites().includes(id);
  }

  toggleFavourite(event: CampusEvent) {
    this.favourites.update((ids) =>
      ids.includes(event.id) ? ids.filter((id) => id !== event.id) : [...ids, event.id],
    );
  }

  onSortChange(value: string) {
    this.sortBy.set(value as SortBy);
  }
}
