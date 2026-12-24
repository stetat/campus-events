import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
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
  private router = inject(Router);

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

  remove() {
    if (!confirm('Delete this event? This cannot be undone.')) {
      return;
    }
    this.api.delete(Number(this.id())).subscribe(() => this.router.navigate(['/']));
  }
}
