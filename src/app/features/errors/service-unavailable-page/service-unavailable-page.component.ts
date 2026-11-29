import { Component } from '@angular/core';
@Component({
 selector: 'app-service-unavailable-page', standalone: true,
 template: `<main aria-labelledby="page-title"><section><img src="brand/andril_logo_crop.png" alt="Andril Admin Portal" width="350" height="80"><h1 id="page-title">Admin service unavailable</h1><p>Administrative access is not available yet.</p><p>Authentication and operational features will become available after their approved integrations are verified.</p></section></main>`,
 styles: [`main { min-height: 100dvh; display: grid; place-items: center; padding: 24px; } section { width: 100%; max-width: 640px; padding: clamp(24px, 5vw, 48px); background: var(--color-surface-white); border: 1px solid var(--color-border-default); border-radius: var(--radius-xl); box-shadow: var(--shadow-md); } img { display: block; max-width: 100%; height: auto; margin-bottom: 32px; } h1 { font-size: clamp(24px, 4vw, 32px); margin-bottom: 16px; } p { margin-top: 12px; line-height: 1.6; color: var(--color-text-primary); }`],
})
export class ServiceUnavailablePageComponent {}
