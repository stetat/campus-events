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
