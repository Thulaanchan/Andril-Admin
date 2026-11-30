import { Component, input, output } from '@angular/core';
import { UserMenuComponent } from '../user-menu/user-menu.component';
@Component({
  selector: 'app-admin-navbar',
  standalone: true,
  imports: [UserMenuComponent],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  readonly health = input<string | null>(null);
  readonly incidents = input<string | null>(null);
  readonly sessionLabel = input('No verified session');
  readonly helpRequested = output<void>();
  readonly logoutRequested = output<void>();
}
