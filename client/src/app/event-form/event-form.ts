import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EventApi } from '../event-api';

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
  serverError = signal<string | null>(null);
  saving = signal(false);

  form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    description: new FormControl('', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    location: new FormControl('', { nonNullable: true }),
    capacity: new FormControl(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  ngOnInit() {
    const id = this.id();
    if (id) {
      this.api.getOne(Number(id)).subscribe({
        next: (event) => {
          this.form.setValue({
            title: event.title,
            description: event.description,
            date: event.date,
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
      next: (event) => this.router.navigate(['/events', event.id]),
      error: (err) => {
        this.serverError.set(err.error?.error ?? 'Something went wrong. Try again.');
        this.saving.set(false);
      },
    });
  }
}
