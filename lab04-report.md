# Lab 04 homework – Loading, errors and a smarter search

Name: Darkhan


---

## Task 1 – Front meets back

![Network tab: GET /api/events and its JSON response from the server](report/lab04-screenshots/t1-list-network)

![Headers of the same request. On a normal reload Chrome answered 304 Not Modified: it revalidated its cached copy with the ETag instead of downloading the list again.](report/lab04-screenshots/t1-headers-304)

![The details page opened by clicking the "Hackathon: apps for the city" card (/events/2)](report/lab04-screenshots/t1-details)

![The list after stopping the server: the error message is shown instead of an empty page](report/lab04-screenshots/t1-error)

![With the cors(...) line removed and "Disable cache" ticked: the requests to /api/events and /api/stats fail with a CORS error, and the page shows "Could not load events"](report/lab04-screenshots/t1-cors-console)

**Why does the browser block the request without `cors(...)`, while opening the same URL directly in a tab works?**
The Angular page runs on `http://localhost:4200` and the API on `http://localhost:3000`. A different port means a different origin. Because of the same-origin policy, a page's JavaScript may only read responses from another origin if the server allows it with an `Access-Control-Allow-Origin` header. Without `cors(...)` the server does not send that header, so the browser hides the response from the page. When I open the URL directly in a tab, no page from another origin is reading it. I am just visiting the API itself, so the same-origin rule does not apply.

**In the Network tab, what were the status code and the time of the request to /api/events?**
Status `200 OK`, time **28 ms** (measured with "Disable cache" ticked). On a normal reload I first got `304 Not Modified` (screenshot above): Chrome still had the list in its cache and only asked the server whether it had changed. This also explains why my first CORS test showed no error: the 304 answer reused the cached `Access-Control-Allow-Origin` header. With "Disable cache" ticked, the CORS error appeared.

---

## Task 2 – A real "not found" page

![An unknown URL shows the NotFound page](report/lab04-screenshots/t2-not-found)
![/events/999 shows a friendly "Event not found" message](report/lab04-screenshots/t2-event-999)


`client/src/app/not-found/not-found.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-not-found',
  styleUrl: './not-found.css',
  templateUrl: './not-found.html',
})
export class NotFound {}
```

`client/src/app/not-found/not-found.html`

```html
<section class="not-found">
  <h1>Page not found</h1>
  <p>Sorry, we couldn't find the page you were looking for. It may have been moved, or the link may be wrong.</p>
  <a routerLink="/">← Back to all events</a>
</section>
```

`client/src/app/not-found/not-found.css`

```css
.not-found {
  text-align: center;
  padding: 3rem 1rem;
}
.not-found p {
  color: #666;
}
```

`client/src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { EventList } from './event-list/event-list';
import { EventDetail } from './event-detail/event-detail';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: EventList, title: 'Campus Events' },
  { path: 'events/:id', component: EventDetail, title: 'Event details' },
  // Must stay last: '**' matches every URL, so routes after it would never be used.
  { path: '**', component: NotFound, title: 'Page not found' },
];
```

`client/src/app/event-detail/event-detail.ts`

```ts
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CampusEvent } from '../campus-event';
import { EventApi } from '../event-api';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-event-detail',
  styleUrl: './event-detail.css',
  templateUrl: './event-detail.html',
})
export class EventDetail implements OnInit {
  private api = inject(EventApi);

  id = input.required<string>();
  event = signal<CampusEvent | null>(null);
  notFound = signal(false);
  error = signal<string | null>(null);

  ngOnInit() {
    this.api.getOne(Number(this.id())).subscribe({
      next: (event) => this.event.set(event),
      error: (err: HttpErrorResponse) => {
        // The API answers 404 when no event has this id.
        // Any other failure (status 0 = server down) is a different problem.
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set('Could not load this event. Is the server running?');
        }
      },
    });
  }
}
```

`client/src/app/event-detail/event-detail.html`

```html
<a routerLink="/">← All events</a>

@if (event(); as e) {
  <h1>{{ e.title }}</h1>
  <p class="meta">{{ e.date | date: 'EEEE d MMMM y, HH:mm' }} · {{ e.location }}</p>
  <p>{{ e.description }}</p>
  <p class="meta">Capacity: {{ e.capacity }} people</p>
} @else if (notFound()) {
  <section class="not-found">
    <h1>Event not found</h1>
    <p>We couldn't find an event with number {{ id() }}. It may have been cancelled or removed.</p>
    <a routerLink="/">Browse all events</a>
  </section>
} @else if (error()) {
  <p class="error">{{ error() }}</p>
} @else {
  <p>Loading…</p>
}
```

**Where in your list of routes is `'**'`? What happens if you move it to the top?**
It is the last route. The router uses the first route that matches the URL, and `'**'` matches every URL. If I moved it to the top, every page, including the list at `/` and `/events/2`, would show "Page not found", because the router would never reach the other routes.

**How does your details page know that event 999 does not exist?**
It asks the server with `GET /api/events/999`. The server cannot find the event and answers with status `404`. In Angular, a 4xx/5xx answer goes to the `error` callback with an `HttpErrorResponse`. I check `err.status === 404` and set `notFound` to true, which shows the "Event not found" message. Other errors (for example status `0` when the server is down) show a different message, "Could not load this event. Is the server running?", because the event might exist and the problem is the connection.

---

## Task 3 – Search on the server

![Typing "board" in the search box sends GET /api/events?q=board to the server](report/lab04-screenshots/t3-search-network)

![The server's answer contains only the matching event](report/lab04-screenshots/t3-search-response)

![Handwritten plan of the search stream (search text → wait 300 ms → cancel old request → new request)](report/lab04-screenshots/plan-photo)


`client/src/app/event-api.ts`

```ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampusEvent } from './campus-event';
import { EventStats } from './event-stats';

const API_URL = 'http://localhost:3000/api';

@Injectable({
  providedIn: 'root',
})
export class EventApi {
  private http = inject(HttpClient);

  // With search text, sends GET /api/events?q=<text>; the server does the filtering.
  getAll(search = ''): Observable<CampusEvent[]> {
    let params = new HttpParams();
    if (search.trim()) {
      params = params.set('q', search.trim());
    }
    return this.http.get<CampusEvent[]>(`${API_URL}/events`, { params });
  }

  getOne(id: number): Observable<CampusEvent> {
    return this.http.get<CampusEvent>(`${API_URL}/events/${id}`);
  }

  getStats(): Observable<EventStats> {
    return this.http.get<EventStats>(`${API_URL}/stats`);
  }
}
```

`client/src/app/event-list/event-list.ts`

```ts
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { CampusEvent } from '../campus-event';
import { EventApi } from '../event-api';
import { EventCard } from '../event-card/event-card';
import { EventStats } from '../event-stats';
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
```

`client/src/app/event-list/event-list.html`

```html
<div class="controls">
  <input
    type="search"
    placeholder="Search events…"
    [value]="search()"
    (input)="search.set($any($event.target).value)"
  />

  <label>
    Sort:
    <select [value]="sortBy()" (change)="onSortChange($any($event.target).value)">
      <option value="date">By date</option>
      <option value="title">By title</option>
    </select>
  </label>
</div>

@if (loading() && events().length === 0) {
  <p>Loading events…</p>
} @else if (error()) {
  <p class="error">{{ error() }}</p>
} @else {
  @if (stats(); as s) {
    <app-event-summary [stats]="s" />
  }

  <p class="count">
    {{ events().length }} {{ events().length === 1 ? 'event' : 'events' }}
    @if (search()) {
      matching "{{ search() }}"
    }
  </p>

  <h2>Upcoming</h2>
  <div class="grid">
    @for (event of upcomingEvents(); track event.id) {
      <app-event-card [event]="event" />
    } @empty {
      <p>No upcoming events match your search.</p>
    }
  </div>

  @if (pastEvents().length > 0) {
    <h2>Past</h2>
    <div class="grid">
      @for (event of pastEvents(); track event.id) {
        <app-event-card [event]="event" />
      }
    </div>
  }
}
```

*(The `debounceTime` and `distinctUntilChanged` lines in `event-list.ts` belong to Task 5.)*

**When is searching on the server better than filtering in the browser? When is it worse?**
Searching on the server is better when there are many events, because the browser only downloads the matching ones and does not need the whole list in memory. It is worse for a small list like ours: every keystroke waits for the network and puts load on the server, while filtering in the browser is instant and works offline.

**How many requests does typing "party" send?**
Without the Task 5 delay: **5**, one per letter (`?q=p`, `?q=pa`, `?q=par`, `?q=part`, `?q=party`), plus the first request when the page opens. I checked this in the Network tab by typing at a normal speed with the `debounceTime` line commented out. When I typed very fast, some letters were merged and an older request showed up as *canceled*: that is `switchMap` dropping a request whose answer is no longer needed. With Task 5 it is 1.

**What could go wrong if the answer for "par" arrives after the answer for "party"?**
The list would show the results for "par" while the search box says "party", so the page would show the wrong events. I prevent this with `switchMap`: when a new search text arrives, it cancels the previous request that has not answered yet, so only the answer for the newest text can reach the list.

---

## Task 4 – Statistics on the page

![Statistics from /api/stats above the list; "Next up" links to the event's details page. For this screenshot I added one future event with POST /api/events.](report/lab04-screenshots/t4-stats)


`client/src/app/event-stats.ts`

```ts
import { CampusEvent } from './campus-event';

// Shape of the JSON returned by GET /api/stats.
export interface EventStats {
  count: number;
  totalCapacity: number;
  nextEvent: CampusEvent | null; // null when no event is in the future
}
```

`client/src/app/event-api.ts`: the `getStats()` method is in the code under Task 3.

`client/src/app/event-summary/event-summary.ts`

```ts
import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventStats } from '../event-stats';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-event-summary',
  templateUrl: './event-summary.html',
  styleUrl: './event-summary.css',
})
export class EventSummary {
  stats = input.required<EventStats>();
}
```

`client/src/app/event-summary/event-summary.html`

```html
<section class="summary">
  <div><strong>{{ stats().count }}</strong> events</div>
  <div><strong>{{ stats().totalCapacity }}</strong> places in total</div>
  <div>
    Next up:
    @if (stats().nextEvent; as next) {
      <a [routerLink]="['/events', next.id]">{{ next.title }}</a>
      <span class="when">({{ next.date | date: 'd MMM, HH:mm' }})</span>
    } @else {
      <strong>No upcoming events</strong>
    }
  </div>
</section>
```

`client/src/app/event-summary/event-summary.css`

```css
.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  background: #edf2f9;
  border-radius: 8px;
}
a {
  font-weight: 700;
  color: #0a4a96;
}
.when {
  margin-left: 0.25rem;
  color: #666;
}
```

In `event-list.ts` (shown under Task 3) the stats are loaded once in the constructor with `this.api.getStats()`. They describe all events, so they do not change with the search.

**Why did you write an interface for the response? What do you lose without it?**
The interface `EventStats` tells TypeScript what the JSON from `/api/stats` looks like. Then the editor autocompletes `stats().totalCapacity`, and if I write a wrong name like `stats().total` or forget that `nextEvent` can be `null`, I get an error when I build, not a blank spot on the page at runtime. Without it the response would be `any` (or `Object`), so I lose type checking and autocomplete, and mistakes would only show up in the browser.

**What does your page show when `nextEvent` is null?**
It shows "Next up: **No upcoming events**" without a link. The template uses `@if (stats().nextEvent; as next)` and falls back to the `@else` block. With the original three events from the server, which are all in the past, `nextEvent` is `null` and the page shows exactly this.

---

## Task 5 (bonus) – Don't flood the server

The change is two operators in the pipe in `event-list.ts` (full file under Task 3):

```ts
debounceTime(300),
distinctUntilChanged(),
```

`debounceTime(300)` waits until the search text has not changed for 300 ms and then passes on only the latest text. `distinctUntilChanged()` skips a request if the text is the same as the previous one.

![Network tab after typing "hackathon": only one request, /api/events?q=hackathon](report/lab04-screenshots/t5-hackathon-network)

**How did you check that typing "hackathon" now sends only one request?**
I opened the Network tab, filtered it to `/api/`, cleared it, typed "hackathon" without stopping, and counted the requests: there was exactly one, `GET /api/events?q=hackathon` with status 200.

**What would the user notice if the delay was 2000 ms instead of 300 ms?**
The app would feel slow: after they stop typing, nothing happens for two seconds, so they might think the search is broken or press Enter and wait. 300 ms is short enough to feel instant but long enough to skip the letters in the middle of a word.
