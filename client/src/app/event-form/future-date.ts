import { AbstractControl, ValidationErrors } from '@angular/forms';

// Returns null when the value is fine, or { past: true } when the date is not in the future.
export function futureDate(control: AbstractControl): ValidationErrors | null {
  // An empty field is the job of Validators.required, so only one message shows at a time.
  if (!control.value) {
    return null;
  }
  return new Date(control.value).getTime() > Date.now() ? null : { past: true };
}
