export interface ReviewPanel {
  readonly title: string;
  readonly columns?: readonly string[];
  readonly filters?: readonly string[];
  readonly notesLabel?: string;
  readonly note?: string;
  readonly secondaryChartTitle?: string;
  readonly kind?:
    | 'chart'
    | 'device'
    | 'diff'
    | 'fields'
    | 'form'
    | 'diagnostic'
    | 'steps'
    | 'summary'
    | 'lifecycle'
    | 'distribution'
    | 'composition'
    | 'trend'
    | 'funnel'
    | 'timeline'
    | 'cohort'
    | 'control';
  readonly labels?: readonly string[];
  readonly wide?: boolean;
  readonly span?: number;
  readonly rowSpan?: number;
  readonly minHeight?: number;
  readonly viewIndex?: number;
}

export interface ReviewOverlay {
  readonly source: string;
  readonly trigger: string;
  readonly title: string;
  readonly layout: 'drawer' | 'dialog';
  readonly width?: number;
  readonly presentation: 'form' | 'metrics' | 'diff' | 'diagnostic' | 'export' | 'table' | 'policy';
  readonly detailTitle: string;
  readonly note: string;
  readonly labels: readonly string[];
  readonly action?: string;
}

export interface CanonicalReview {
  readonly id: string;
  readonly title: string;
  readonly navigation: 'notifications' | 'analytics' | 'audit' | 'security' | 'roles';
  readonly section: string;
  readonly navigationTabs?: readonly string[];
  readonly summary?: readonly string[];
  readonly policyNote?: string;
  readonly wizard?: readonly (readonly string[])[];
  readonly metrics?: readonly string[];
  readonly filters?: readonly string[];
  readonly filtersBeforeMetrics?: boolean;
  readonly panels: readonly ReviewPanel[];
  readonly overlays: readonly [ReviewOverlay, ReviewOverlay];
  readonly actions?: readonly string[];
  readonly links?: readonly { label: string; path: string }[];
}
