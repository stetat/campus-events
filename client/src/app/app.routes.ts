import { Routes } from '@angular/router';
import { EventList } from './event-list/event-list';
import { EventDetail } from './event-detail/event-detail';

export const routes: Routes = [
  { path: '', component: EventList, title: 'Campus Events' },
  { path: 'events/:id', component: EventDetail, title: 'Event details' },
  { path: '**', redirectTo: '' },
];
