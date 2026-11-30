import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  template: `
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      @switch (name()) {
        @case ('panel') {
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        }
        @case ('list') {
          <path d="M9 7h11M9 12h11M9 17h11" />
          <path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01" />
        }
        @case ('target') {
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        }
        @case ('sun') {
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
        }
        @case ('moon') {
          <path d="M16.5 13.5A6.5 6.5 0 1 1 10.2 4 5.2 5.2 0 0 0 16.5 13.5Z" />
        }
        @case ('chevron-left') {
          <path d="M14.5 5.5 8.5 12l6 6.5" />
        }
        @case ('chevron-right') {
          <path d="M9.5 5.5 15.5 12l-6 6.5" />
        }
        @case ('plus') {
          <path d="M12 6v12M6 12h12" />
        }
        @case ('pencil') {
          <path d="M13.5 6.5 17.5 10.5 8 20H4v-4L13.5 6.5Z" />
          <path d="M12 8 16 12" />
        }
        @case ('trash') {
          <path d="M5 7.5h14" />
          <path d="M9.5 7.5V5.5h5v2" />
          <path d="M8 7.5 8.8 19h6.4l.8-11.5" />
        }
        @case ('close') {
          <path d="M7 7l10 10M17 7 7 17" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<
    'panel' | 'list' | 'target' | 'sun' | 'moon' | 'chevron-left' | 'chevron-right' | 'plus' | 'pencil' | 'trash' | 'close'
  >();
}
