import { Component, input, output } from '@angular/core';
@Component({
  selector: 'app-search-input',
  standalone: true,
  template: `<label
    ><span class="sr-only">{{ label() }}</span
    ><input
      type="search"
      [attr.aria-label]="label()"
      [placeholder]="label()"
      [value]="value()"
      (input)="valueChanged.emit($any($event.target).value)"
  /></label>`,
  styles: [
    `
      input {
        height: 38px;
        width: 240px;
        max-width: 100%;
        padding: 0 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #fff;
        color: #163238;
        font: 13px system-ui;
      }
      input:focus-visible {
        outline: 3px solid #006d77;
        outline-offset: 2px;
      }
      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
    `,
  ],
})
export class SearchInputComponent {
  readonly value = input('');
  readonly label = input('Search case ID');
  readonly valueChanged = output<string>();
}
