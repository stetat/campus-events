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
