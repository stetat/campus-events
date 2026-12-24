# Lab 05 homework: Better forms

Name: Darkhan

---

## Task 1: Create, edit, delete

![Creating an event: the filled in form](report/lab05-screenshots/t1-create)

![After saving, the details page of the new event opens (/events/4)](report/lab05-screenshots/t1-details)

![The new event is in the list, under Upcoming](report/lab05-screenshots/t1-list)

![Editing: the same form, already filled with the event. Here the title and capacity are changed](report/lab05-screenshots/t1-edit)

![The details page after saving the edit](report/lab05-screenshots/t1-edited)

![Clicking Delete: the browser asks for confirmation first (shown here on the Welcome party event)](report/lab05-screenshots/t1-delete-confirm)

![The list after deleting the chess tournament: it is gone](report/lab05-screenshots/t1-deleted)

![Capacity 2.5: the message comes from the server](report/lab05-screenshots/t1-server-says)

**Why did the browser not catch the capacity of 2.5?**
The form only has the rules `Validators.required` and `Validators.min(1)`, and 2.5 is not empty and is greater than 1, so for Angular the form is valid. The plain HTML input would complain about 2.5, because the default `step` of a number input is 1, but Angular adds `novalidate` to the form, which switches the browser's own checks off. So the request was sent, and the server rejected it with status 400, because it checks `Number.isInteger(body.capacity)`. The form shows the text from the server's answer.

**List the steps that happen between clicking "Save" and seeing the details page.**

1. The click submits the form, and `(ngSubmit)` calls `save()`.

2. `save()` checks `form.invalid`. If something is wrong, it marks all fields as touched, so the messages appear, and stops.

3. `saving` becomes `true`, so the button is disabled and shows "Saving…". This prevents a double click from creating two events.

4. `getRawValue()` collects the values. Without an `id` we call `api.create(data)`, with an `id` we call `api.update(id, data)`. `subscribe` sends the request: POST or PUT with JSON in the body.

5. The server validates the data, gives a new event its id, stores it and answers with the saved event (201 for a new one, 200 for an edit).

6. The `next` function marks the form as pristine and calls `router.navigate(['/events', event.id])` with the id from the server.

7. The router runs the unsaved changes guard, which allows leaving, and opens `EventDetail`. That component sends GET `/api/events/:id` and shows the event when the answer arrives.

**Why do we ask for confirmation before deleting, but not before saving?**
Deleting cannot be undone, and one wrong click is enough to lose the event. Saving is what the user has just been working towards, and a mistake can be fixed by editing again. If we asked every time, people would start clicking OK without reading, and then the question before deleting would not protect them either.

---

## Task 2: A custom validator

![A date in the past: the message appears under the date field](report/lab05-screenshots/t2-past-date)

![A date later today, one hour from now, is accepted](report/lab05-screenshots/t2-one-hour)

`client/src/app/event-form/future-date.ts`

```ts
import { AbstractControl, ValidationErrors } from '@angular/forms';

// Returns null when the value is fine, or { past: true } when the date is not in the future.
export function futureDate(control: AbstractControl): ValidationErrors | null {
  // An empty field is the job of Validators.required, so only one message shows at a time.
  if (!control.value) {
    return null;
  }
  return new Date(control.value).getTime() > Date.now() ? null : { past: true };
}
```

The validator is added to the date control:

`client/src/app/event-form/event-form.ts`

```ts
date: new FormControl('', {
  nonNullable: true,
  validators: [Validators.required, futureDate],
}),
```

The two messages under the date field:

`client/src/app/event-form/event-form.html`

```html
@if (form.controls.date.touched && form.controls.date.hasError('required')) {
  <p class="field-error">Pick a date and time.</p>
} @else if (form.controls.date.touched && form.controls.date.hasError('past')) {
  <p class="field-error">The event must be in the future.</p>
}
```

The server already checks the same rule from lab 2, task 3:

`server/index.js`

```js
if (typeof body.date !== 'string' || new Date(body.date) < now ||Number.isNaN(Date.parse(body.date))) {
  return 'date must be a valid date in the future, e.g. ' + now;
}
```

**What does your validator say about a date later today, one hour from now? Is that right?**
It returns `null`, so the date is accepted. That is right, because the event has not started yet. The validator compares the full date and time with the current moment, not only the day. One hour ago is rejected, even though it is also today. The value from `datetime-local` has no time zone, so `new Date(...)` reads it as the user's local time, which is what the user means.

**Why should the server check the same rule again?**
The check in the browser is only for comfort. Anyone can send a request to the API without my form, for example with curl, or change the JavaScript in their browser. A POST with a date in January 2026 sent directly to the API gets the answer 400. Also, the validator runs when the value changes. If the form stays open for a long time, a date that was in the future can become past before the user clicks "Save", and then only the server notices.

---

## Task 3: Don't lose my work

![Handwritten plan of the unsaved changes guard](report/lab05-screenshots/plan-photo)

![Something was typed and a link was clicked: the question appears](report/lab05-screenshots/t3-unsaved-confirm)

![After answering Cancel, the form is still open and the text is still there](report/lab05-screenshots/t3-stayed)

`client/src/app/event-form/unsaved-changes-guard.ts`

```ts
import { CanDeactivateFn } from '@angular/router';
import { EventForm } from './event-form';

// The router calls this before it leaves the form. Returning false cancels the navigation.
export const unsavedChangesGuard: CanDeactivateFn<EventForm> = (component) => {
  // dirty = the user has typed something. Filling the form with setValue() does not count.
  if (!component.form.dirty) {
    return true;
  }
  return confirm('You have unsaved changes. Leave anyway?');
};
```

The guard is connected to both form routes:

`client/src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { EventList } from './event-list/event-list';
import { EventDetail } from './event-detail/event-detail';
import { EventForm } from './event-form/event-form';
import { unsavedChangesGuard } from './event-form/unsaved-changes-guard';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: EventList, title: 'Campus Events' },
  // Must come before 'events/:id', otherwise the router would treat "new" as an id.
  {
    path: 'events/new',
    component: EventForm,
    title: 'New event',
    canDeactivate: [unsavedChangesGuard],
  },
  { path: 'events/:id', component: EventDetail, title: 'Event details' },
  {
    path: 'events/:id/edit',
    component: EventForm,
    title: 'Edit event',
    canDeactivate: [unsavedChangesGuard],
  },
  // Must stay last: '**' matches every URL, so routes after it would never be used.
  { path: '**', component: NotFound, title: 'Page not found' },
];
```

After a successful save the form is marked as unchanged:

`client/src/app/event-form/event-form.ts`

```ts
next: (event) => {
  // Everything is saved now, so the guard must not ask about unsaved changes.
  this.form.markAsPristine();
  this.router.navigate(['/events', event.id]);
},
```

A `canDeactivate` guard is a function that the router calls before it leaves a page. Angular gives it the component, so it can look at `form.dirty`. This flag becomes `true` when the user types something. Filling the form with `setValue()` does not change it, so opening the edit form and leaving without typing does not ask.

**Trace it: the user types a title, clicks "Save", then clicks a link. Does the question appear? Why?**
It depends on whether the save succeeded.

If the other required fields are filled in too, no. Typing makes the form dirty. After the server answers, `markAsPristine()` sets `dirty` back to `false`, then `navigate()` runs. The guard sees `dirty` is `false` and lets the user go to the details page. The next link is clicked there, where there is no form and no guard.

If only the title was typed, yes. The date is missing, so the form is invalid and `save()` stops before sending anything. The form is still dirty, and when the user clicks a link the question appears. That is correct, because nothing was saved. The same happens if the server rejects the data.

**What would break if the form still counted as changed after saving?**
The guard also runs when my own code calls `router.navigate(...)` after saving. The user would see "You have unsaved changes" right after a successful save, which is not true. If they clicked Cancel, they would stay on the form with the button stuck on "Saving…", because `saving` is still `true`. They might think the event was not saved and create it again.

---

## Task 4: Character counter

![Exactly 500 characters: allowed](report/lab05-screenshots/t4-500)

![501 characters: the counter is red and the event is not saved](report/lab05-screenshots/t4-501)

The limit, in `event-form.ts`:

```ts
const MAX_DESCRIPTION = 500;
```

`client/src/app/event-form/event-form.ts`

```ts
description: new FormControl('', {
  nonNullable: true,
  validators: [Validators.maxLength(MAX_DESCRIPTION)],
}),
```

The counter:

`client/src/app/event-form/event-form.ts`

```ts
// valueChanges emits on every keystroke and also on setValue(), so the counter
// is right while typing and after an existing event has been loaded.
maxDescription = MAX_DESCRIPTION;
private description = toSignal(this.form.controls.description.valueChanges, {
  initialValue: '',
});
descriptionLength = computed(() => this.description().length);
```

`client/src/app/event-form/event-form.html`

```html
<p class="counter" [class.over]="form.controls.description.hasError('maxlength')">
  {{ descriptionLength() }} / {{ maxDescription }}
</p>
```

`client/src/app/event-form/event-form.css`

```css
.counter {
  margin: 0;
  color: #666;
  font-size: 0.875rem;
}
.counter.over {
  color: #b00020;
  font-weight: 700;
}
```

Saving is blocked by the check that was already in `save()`: too long a description makes `form.invalid` true, so no request is sent.

**Which value does your counter read, and why does it update on every keystroke?**
It reads the length of the description control's value, the same text that `Validators.maxLength` checks, so the counter and the rule always agree. On every keystroke the textarea fires an `input` event, Angular updates the control, and its `valueChanges` stream emits the new text. `toSignal` turns that stream into a signal, `descriptionLength` is computed from it, and Angular updates the page when a signal used in the template changes. `valueChanges` also emits after `setValue()`, so the counter is right when the edit form loads an existing event.

**What happens with exactly 500 characters, and with 501?**
With 500 the counter shows "500 / 500" in grey and the event can be saved, because `maxLength(500)` allows up to and including 500. With 501 the control gets the `maxlength` error, the counter shows "501 / 500" in red, and "Save event" does nothing until the text is shorter. The user can still type past the limit. The validator does not cut the text, so nothing pasted is silently lost.

---

## Task 5 (bonus): Duplicate an event

![The New event form after clicking Duplicate: same data, "(copy)" in the title, empty date](report/lab05-screenshots/t5-copy-form)

![After choosing a date and saving: the original and the copy are both in the list](report/lab05-screenshots/t5-both)

The button, next to Edit and Delete:

`client/src/app/event-detail/event-detail.html`

```html
<div class="actions">
  <a [routerLink]="['/events', e.id, 'edit']">Edit</a>
  <button type="button" routerLink="/events/new" [queryParams]="{ copy: e.id }">Duplicate</button>
  <button type="button" (click)="remove()">Delete</button>
</div>
```

The form gets one more optional input:

`client/src/app/event-form/event-form.ts`

```ts
// Set on /events/new?copy=3 (duplicating event 3). The router fills it from the query string.
copy = input<string>();
```

and uses it when it opens:

`client/src/app/event-form/event-form.ts`

```ts
ngOnInit() {
  const id = this.id();
  const sourceId = id ?? this.copy();
  if (sourceId) {
    this.api.getOne(Number(sourceId)).subscribe({
      next: (event) => {
        this.form.setValue({
          // A copy gets a new title and no date; an edited event keeps both.
          title: id ? event.title : `${event.title} (copy)`,
          description: event.description,
          date: id ? event.date : '',
          location: event.location,
          capacity: event.capacity,
        });
      },
      error: (err) => {
        this.serverError.set(err.error?.error ?? 'Could not load this event.');
      },
    });
  }
}

```

**How does the form know it should be filled with a copy? Where does the data come from?**
From the URL. The "Duplicate" button opens `/events/new?copy=4`. Because the router is set up with `withComponentInputBinding()`, it puts the query parameter `copy` into the input with the same name. If `copy` is set, the form loads that event from the server with GET `/api/events/4`, the same `getOne` as for editing, so the data is fresh and the page also works after a reload. `id` stays empty, so `save()` calls `create` (POST) and not `update`. That is why the original does not change.

**Why should the date be empty in the copy?**
A copy is usually the same event on another day. If the old date was filled in, it would be easy to save without noticing and get two events at the same time. The old date may also be in the past, and then the form would not accept it. With an empty field, `Validators.required` makes the user choose a date.

---

## Complete form files

The form is shared by all the tasks, so here are the whole files.

`client/src/app/event-form/event-form.ts`

```ts
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EventApi } from '../event-api';
import { futureDate } from './future-date';

const MAX_DESCRIPTION = 500;

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-event-form',
  styleUrl: './event-form.css',
  templateUrl: './event-form.html',
})
export class EventForm implements OnInit {
  private api = inject(EventApi);
  private router = inject(Router);

  // Empty on /events/new (creating), set on /events/:id/edit (editing).
  id = input<string>();
  // Set on /events/new?copy=3 (duplicating event 3). The router fills it from the query string.
  copy = input<string>();
  serverError = signal<string | null>(null);
  saving = signal(false);

  form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(MAX_DESCRIPTION)],
    }),
    date: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, futureDate],
    }),
    location: new FormControl('', { nonNullable: true }),
    capacity: new FormControl(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  // valueChanges emits on every keystroke and also on setValue(), so the counter
  // is right while typing and after an existing event has been loaded.
  maxDescription = MAX_DESCRIPTION;
  private description = toSignal(this.form.controls.description.valueChanges, {
    initialValue: '',
  });
  descriptionLength = computed(() => this.description().length);

  ngOnInit() {
    const id = this.id();
    const sourceId = id ?? this.copy();
    if (sourceId) {
      this.api.getOne(Number(sourceId)).subscribe({
        next: (event) => {
          this.form.setValue({
            // A copy gets a new title and no date; an edited event keeps both.
            title: id ? event.title : `${event.title} (copy)`,
            description: event.description,
            date: id ? event.date : '',
            location: event.location,
            capacity: event.capacity,
          });
        },
        error: (err) => {
          this.serverError.set(err.error?.error ?? 'Could not load this event.');
        },
      });
    }
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);

    const data = this.form.getRawValue();
    const id = this.id();
    const request = id ? this.api.update(Number(id), data) : this.api.create(data);

    request.subscribe({
      next: (event) => {
        // Everything is saved now, so the guard must not ask about unsaved changes.
        this.form.markAsPristine();
        this.router.navigate(['/events', event.id]);
      },
      error: (err) => {
        this.serverError.set(err.error?.error ?? 'Something went wrong. Try again.');
        this.saving.set(false);
      },
    });
  }
}
```

`client/src/app/event-form/event-form.html`

```html
<a routerLink="/">← All events</a>
<h1>{{ id() ? 'Edit event' : 'New event' }}</h1>

<form [formGroup]="form" (ngSubmit)="save()">
  <label>
    Title
    <input formControlName="title" />
  </label>
  @if (form.controls.title.touched && form.controls.title.invalid) {
    <p class="field-error">The title needs at least 3 characters.</p>
  }

  <label>
    Description
    <textarea formControlName="description" rows="4"></textarea>
  </label>
  <p class="counter" [class.over]="form.controls.description.hasError('maxlength')">
    {{ descriptionLength() }} / {{ maxDescription }}
  </p>

  <label>
    Date and time
    <input type="datetime-local" formControlName="date" />
  </label>
  @if (form.controls.date.touched && form.controls.date.hasError('required')) {
    <p class="field-error">Pick a date and time.</p>
  } @else if (form.controls.date.touched && form.controls.date.hasError('past')) {
    <p class="field-error">The event must be in the future.</p>
  }

  <label>
    Location
    <input formControlName="location" />
  </label>

  <label>
    Capacity
    <input type="number" formControlName="capacity" min="1" />
  </label>
  @if (form.controls.capacity.touched && form.controls.capacity.invalid) {
    <p class="field-error">Capacity must be at least 1.</p>
  }

  @if (serverError()) {
    <p class="server-error">Server says: {{ serverError() }}</p>
  }

  <button type="submit" [disabled]="saving()">
    {{ saving() ? 'Saving…' : 'Save event' }}
  </button>
</form>
```

`client/src/app/event-form/event-form.css`

```css
form {
  display: grid;
  gap: 0.75rem;
  max-width: 32rem;
}
label {
  display: grid;
  gap: 0.25rem;
  font-weight: 600;
}
input,
textarea {
  padding: 0.5rem;
  font: inherit;
  font-weight: 400;
}
.field-error,
.server-error {
  margin: 0;
  color: #b00020;
}
.server-error {
  padding: 0.5rem 0.75rem;
  background: #fdecee;
}
.counter {
  margin: 0;
  color: #666;
  font-size: 0.875rem;
}
.counter.over {
  color: #b00020;
  font-weight: 700;
}
button {
  justify-self: start;
  padding: 0.5rem 1.25rem;
  font: inherit;
}
```
