import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { CampusEvent } from '../campus-event';
import { EventApi } from '../event-api';
import { EventCard } from '../event-card/event-card';
import { EventStats } from '../event-stats';
import { EventSummary } from '../event-summary/event-summary';

type SortBy = 'date' | 'title';

@Component({
  imports: [EventCard, EventSummary, RouterLink],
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
  stats = signal<EventStats | null>(null);

  // The server already filtered by the search text; here we only sort a COPY.
  visibleEvents = computed(() => {
    const sortBy = this.sortBy();
    return [...this.events()].sort((a, b) =>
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
    // Stats are about ALL events, so they are loaded once and do not follow the search.
    // If this fails we simply hide the box; the list shows its own error.
    this.api.getStats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: () => this.stats.set(null),
    });

    // toObservable turns the search signal into a stream: it emits the current
    // text once at the start, and again every time the user changes it.
    toObservable(this.search)
      .pipe(
        // Wait until the user has stopped typing for 300 ms, then pass on only the last text.
        debounceTime(300),
        // Skip the request if the text is the same as last time (e.g. "abc" -> "ab" -> "abc" within 300 ms).
        distinctUntilChanged(),
        tap(() => this.loading.set(true)),
        // switchMap: for every new search text, start a new request and
        // CANCEL the previous one if it has not answered yet. So an old,
        // slow answer ("par") can never overwrite a newer one ("party").
        switchMap((q) =>
          this.api.getAll(q).pipe(
            tap(() => this.error.set(null)),
            // Handle the error inside, so one failed request does not stop the search for good.
            catchError(() => {
              this.error.set('Could not load events. Is the server running?');
              return of([] as CampusEvent[]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((events) => {
        this.events.set(events);
        this.loading.set(false);
      });
  }

  onSortChange(value: string) {
    this.sortBy.set(value as SortBy);
  }
}
