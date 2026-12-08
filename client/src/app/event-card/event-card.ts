import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CampusEvent } from '../campus-event';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-event-card',
  styleUrl: './event-card.css',
  templateUrl: './event-card.html',
})
export class EventCard {
  event = input.required<CampusEvent>();
}
