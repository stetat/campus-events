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
