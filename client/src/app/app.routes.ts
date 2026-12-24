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
