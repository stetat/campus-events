# Lab 03 homework – More signals, more computed values

Name: Darkhan

For this homework I added four more events to `event-list.ts` (seven events in total). Three of them are in the future (5 Dec 2026, 10 Dec 2026, 14 Jan 2027) and four are in the past (30 Sep, 15 Oct, 22 Oct and 7 Nov 2026), so both the Upcoming and the Past sections have something to show.

---

## Task 1 – The list works

**[Screenshot 1: the list with text typed in the search box, showing the filtered results]**

**[Screenshot 2: the "I'm interested" message after clicking a card. Take this screenshot from the guide version, before Task 3 replaced the message with favourites.]**

**What does `computed` do?**
`computed` creates a read-only signal whose value is calculated from other signals. In my list, `visibleEvents` reads `events()` and `search()` and returns the filtered list. Angular remembers which signals were read and keeps the result cached. When I type in the search box, `search` changes, so `visibleEvents` is marked as outdated and is calculated again the next time the template reads it.

**What if `visibleEvents` were a normal method?**
The page would still work, but the filter would run on every change detection cycle, even if neither the search text nor the list had changed. With more events or more complex logic this wastes work. Also, the value would not be a signal, so other `computed` signals could not depend on it in the same efficient way.

**When does a computed signal calculate its value again?**
Only when at least one of the signals it read during the last calculation has changed, and then only when someone reads the value again. If nothing it depends on changed, it just returns the cached value.

**What happens with `this.events().push(...)` instead of `set` or `update`?**
The new event is added to the array, but nothing updates on the screen. `push` changes the same array object in place, and the signal still holds the same reference, so it does not know anything changed. It does not notify `visibleEvents` or the template. With `set` or `update` and a new array (for example `[...events, newEvent]`), the signal gets a new value and everything that depends on it updates.

---

## Task 2 – Upcoming and past

**[Screenshot 3: the list with the "Upcoming" and "Past" headings]**
**[Screenshot 4: a search that only matches upcoming events, so the "Past" section is hidden]**

Code (`event-list.ts`, the relevant part):

```ts
  // An event is upcoming if its start time is now or later (date AND time are compared).
  upcomingEvents = computed(() =>
    this.visibleEvents().filter((e) => new Date(e.date).getTime() >= Date.now()),
  );

  pastEvents = computed(() =>
    this.visibleEvents().filter((e) => new Date(e.date).getTime() < Date.now()),
  );
```

Code (`event-list.html`):

```html
<h2>Upcoming</h2>
<div class="grid">
  @for (event of upcomingEvents(); track event.id) {
    <app-event-card
      [event]="event"
      [favourite]="isFavourite(event.id)"
      (toggleFavourite)="toggleFavourite($event)"
    />
  } @empty {
    <p>No upcoming events match your search.</p>
  }
</div>

@if (pastEvents().length > 0) {
  <h2>Past</h2>
  <div class="grid">
    @for (event of pastEvents(); track event.id) {
      <app-event-card
        [event]="event"
        [favourite]="isFavourite(event.id)"
        (toggleFavourite)="toggleFavourite($event)"
      />
    }
  </div>
}
```

**How does my code decide if an event is upcoming or past? Where does an event that starts later today end up?**
I convert the event's `date` string to a timestamp with `new Date(e.date).getTime()` and compare it with `Date.now()`. If the start time is now or later, the event is upcoming; otherwise it is past. Because I compare the full date **and time**, an event that starts later today is still upcoming. It only becomes past once its start time has passed (after the list is recalculated, for example when I search or reload the page, because `Date.now()` is not a signal).

**Why two computed signals instead of filtering inside the template?**
The template should only display data, not contain logic. With computed signals, the filtering is written once in TypeScript, it is easy to read and test, and the result is cached, so it does not run again on every change detection. Both signals are built on `visibleEvents`, so they automatically respect the search box. I can also use `pastEvents().length` to hide the Past section.

---

## Task 3 – Favourites

**[Screenshot 5: some cards marked as favourites (gold border and star), and "3 favourites" in the count line at the top]**

Code (`event-list.ts`):

```ts
favourites = signal<number[]>([]);

favouriteCount = computed(() => this.favourites().length);

isFavourite(id: number): boolean {
  return this.favourites().includes(id);
}

toggleFavourite(event: CampusEvent) {
  this.favourites.update((ids) =>
    ids.includes(event.id) ? ids.filter((id) => id !== event.id) : [...ids, event.id],
  );
}
```

Code (`event-card.ts`):

```ts
import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CampusEvent } from '../campus-event';

@Component({
  imports: [DatePipe],
  selector: 'app-event-card',
  styleUrl: './event-card.css',
  templateUrl: './event-card.html',
})
export class EventCard {
  event = input.required<CampusEvent>();
  favourite = input(false);
  toggleFavourite = output<CampusEvent>();
}
```

Code (`event-card.html`):

```html
<article class="card" [class.favourite]="favourite()">
  <p class="date">
    @if (favourite()) {
      <span class="star" aria-label="Favourite">★</span>
    }
    {{ event().date | date: 'EEE d MMM y, HH:mm' }}
  </p>
  <h2>{{ event().title }}</h2>
  <p class="meta">{{ event().location }} · {{ event().capacity }} places</p>
  @if (event().description) {
    <p>{{ event().description }}</p>
  }
  <button type="button" (click)="toggleFavourite.emit(event())">
    {{ favourite() ? '★ Remove from favourites' : '☆ Add to favourites' }}
  </button>
</article>
```

Code (`event-card.css`, added):

```css
.card.favourite {
  border: 2px solid #e0a800;
  background: #fffbea;
}
.star {
  color: #e0a800;
}
```

**Trace: `favourites` is `[2, 5]`, the user clicks event 2, then event 7.**
- Click on event 2: 2 is already in the array, so it is removed with `filter`, and the signal becomes `[5]`.
- Click on event 7: 7 is not in the array, so it is added with `[...ids, 7]`, and the signal becomes `[5, 7]`.

**Why does the card get a `favourite` input instead of keeping this information itself?**
The list of favourites belongs to `EventList`, because the list needs it too (to show the "N favourites" count). If each card kept its own state, the parent could not count favourites, and the state would be lost whenever a card is destroyed and created again (for example when it disappears because of the search). With an input, there is one source of truth and the card is a simple "display" component: it shows what it receives and only emits an event when the button is clicked.

---

## Task 4 – Sorting

**[Screenshot 6: the list sorted "By title"]**
**[Screenshot 7: the list sorted "By date"]**

Code (`event-list.ts`):

```ts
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

  onSortChange(value: string) {
    this.sortBy.set(value as SortBy);
  }
```

Code (`event-list.html`):

```html
  <label>
    Sort:
    <select [value]="sortBy()" (change)="onSortChange($any($event.target).value)">
      <option value="date">By date</option>
      <option value="title">By title</option>
    </select>
  </label>
```

**Do I sort a copy of the array or the original? What could go wrong with the original?**
I sort a copy (`[...filtered].sort(...)`). JavaScript's `sort()` changes the array in place. If I sorted the original array from the `events` signal, I would change the signal's data without the signal knowing, the same problem as with `push` in Task 1. The original order would also be lost, and other code using `events()` would suddenly see a different order.

**How does sorting work together with the search box?**
Both happen in the same computed signal, `visibleEvents`. It first filters by the search text, then sorts the result by the chosen option. Because it reads both `search()` and `sortBy()`, a change to either one recalculates the list. Upcoming and Past are built from `visibleEvents`, so they are filtered and sorted too.

---

## Task 5 (bonus) – A component of my own: `event-summary`

Generated with `ng generate component event-summary --skip-tests`.

**[Screenshot 8: the summary box above the list: number of events, total capacity, next event]**

Code (`event-summary.ts`):

```ts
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
```

Code (`event-summary.html`):

```html
<section class="summary">
  <div><strong>{{ count() }}</strong> events</div>
  <div><strong>{{ totalCapacity() }}</strong> places in total</div>
  <div>
    Next up:
    <strong>{{ nextUpcomingTitle() ?? 'No upcoming events' }}</strong>
  </div>
</section>
```

Used in `event-list.html`:

```html
<app-event-summary [events]="events()" />
```

**Why is the summary a separate component with an input, and not part of `EventList`?**
It has its own job (summarising), so `EventList` stays smaller and easier to read. Because it gets the events through an input and does not depend on `EventList`, it can be reused anywhere with any list of events, for example a list of only favourites or only search results. It is also easier to test: give it an array and check the output.

**What does the summary show when there is no upcoming event?**
`nextUpcomingTitle` returns `null`, and the template shows **"Next up: No upcoming events"** instead (using `?? 'No upcoming events'`). The count and the total capacity still show normally, and with an empty list they show 0.

---

## Handwritten plan

**[Photo: a handwritten plan or sketch for one task, for example Task 3: EventList holds `favourites = [ids]` → passes `[favourite]` down to each card → the card emits `toggleFavourite` up → the list updates the signal]**
