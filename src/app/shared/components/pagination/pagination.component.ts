import { Component, computed, input, output } from '@angular/core';
@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `<nav aria-label="Record pagination">
    <span>{{ total() }} matching records · Page {{ safePage() }} of {{ pages() }}</span>
    <div>
      <button
        type="button"
        aria-label="Previous page"
        [disabled]="safePage() <= 1"
        (click)="pageChanged.emit(safePage() - 1)"
      >
        Previous</button
      ><button
        type="button"
        aria-label="Next page"
        [disabled]="safePage() >= pages()"
        (click)="pageChanged.emit(safePage() + 1)"
      >
        Next
      </button>
    </div>
    <label
      >Records per page
      <select [value]="size()" (change)="sizeChanged.emit(+$any($event.target).value)">
        <option [value]="5">5</option>
        <option [value]="10">10</option>
        <option [value]="25">25</option>
        <option [value]="50">50</option>
      </select></label
    >
  </nav>`,
  styles: [
    `
      nav {
        padding: 16px 24px;
        border-top: 1px solid #d9e9e8;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        color: #64748b;
        font-size: 12px;
      }
      div {
        display: flex;
        gap: 8px;
      }
      button,
      select {
        padding: 6px 10px;
        border: 1px solid #d9e9e8;
        border-radius: 6px;
        background: #fff;
        color: #163238;
      }
      button:focus-visible,
      select:focus-visible {
        outline: 3px solid #006d77;
      }
      button:disabled {
        opacity: 0.5;
      }
      @media (max-width: 1000px) {
        nav {
          flex-wrap: wrap;
        }
      }
    `,
  ],
})
export class PaginationComponent {
  readonly total = input(0);
  readonly page = input(1);
  readonly size = input(5);
  readonly pageChanged = output<number>();
  readonly sizeChanged = output<number>();
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  readonly safePage = computed(() => Math.min(this.pages(), Math.max(1, this.page())));
}
