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
