// ISOLATED_ADMIN_REVIEW_PRESENTATION_ONLY. Synthetic design data; never operational authority.
import { ReviewView } from '../../src/app/shared/components/review-presentation/review-view';
export const AD10_FIXTURE: ReviewView = {
  status: 'ready',
  data: {
    screen: 'AD10',
    resourceId: null,
    fields: {
      f0: {
        value: '/',
      },
      f1: {
        value: '/',
      },
      f2: {
        value: 'Andril Map POI Approvals',
      },
      f3: {
        value: 'Andril Map POI & Photo Approvals',
      },
      f4: {
        value: 'Andril Map & Flight Points Engine',
      },
      f5: {
        value: 'Location Verification Standards:',
      },
      f6: {
        value: 'Distance to attraction:',
      },
      f7: {
        value: '≤ 100m',
      },
      f8: {
        value: '• Device GPS accuracy:',
      },
      f9: {
        value: '≤ 30m',
      },
      f10: {
        value: '• Camera capture:',
      },
      f11: {
        value: '≤ 2 min fresh',
      },
      f12: {
        value: '• One in-app photo (no gallery).',
      },
      f13: {
        value: 'Note: GPS evidence is not spoof-proof; backend verification required.',
      },
      f14: {
        value: 'Approved Flight Points (FP) Reward Logic:',
      },
      f15: {
        value: 'First approved user/place contribution:',
      },
      f16: {
        value: '+5 FP',
      },
      f17: {
        value: '• First Explorer (unmarked attraction):',
      },
      f18: {
        value: '+10 FP',
      },
      f19: {
        value: '• Both:',
      },
      f20: {
        value: '15 FP Total',
      },
      f21: {
        value: '.',
      },
      f22: {
        value: 'Atomic & idempotent: duplicate user/place contributions award 0 FP.',
      },
      f23: {
        value: '19 Items',
      },
      f24: {
        value: '4 First Explorer Triage',
      },
      f25: {
        value: '24.6 m',
      },
      f26: {
        value: 'Passed ≤100m Standard',
      },
      f27: {
        value: '12.4 m',
      },
      f28: {
        value: 'Passed ≤30m Threshold',
      },
      f29: {
        value: '185 FP',
      },
      f30: {
        value: 'Flight Points Awarded (24h)',
      },
      f31: {
        value: 'Ledger Preview & Commit Heuristics',
      },
      f32: {
        value: 'Pending Review (19)',
      },
      f33: {
        value: 'Approved Submissions (248)',
      },
      f34: {
        value: 'Rejected (31)',
      },
    },
    rows: [
      {
        id: 'TEST-AD10-001',
        variant: 0,
        fields: {
          f35: {
            value: 'TEST-MAP-001',
          },
          f36: {
            value: '12m ago',
          },
          f37: {
            value: '42.3601Â° N, 71.0942Â° W • North Quad',
          },
          f38: {
            value: 'Unmarked POI • First Explorer Eligible',
          },
          f39: {
            value: 'Test Map Contributor',
          },
          f40: {
            value: '410 FP • 0 Dupes',
          },
          f41: {
            value: 'Photo unavailable',
          },
          f42: {
            value: 'In-App Camera',
          },
          f43: {
            value: 'Session: 48s (< 2 min)',
          },
          f44: {
            value: 'EXIF Fresh • No Gallery',
          },
          f45: {
            value: 'Dist: 34m (< 100m client check)',
          },
          f46: {
            value: 'Accuracy: ±14m (≤ 30m client check)',
          },
          f47: {
            value: 'Client evidence advisory',
          },
          f48: {
            value: 'â­ 15 FP potential (+5 +10)',
          },
          f49: {
            value: 'First Explorer + Place',
          },
          f50: {
            value: 'Pending Review',
          },
        },
        filters: {},
        categories: ['Pending Review', 'First Explorer Candidates'],
      },
      {
        id: 'TEST-AD10-002',
        variant: 1,
        fields: {
          f51: {
            value: 'TEST-MAP-002',
          },
          f52: {
            value: '25m ago',
          },
          f53: {
            value: '42.3582Â° N, 71.0990Â° W • West Gardens',
          },
          f54: {
            value: 'Existing POI • Additional Photo',
          },
          f55: {
            value: 'Test Map Contributor',
          },
          f56: {
            value: '180 FP • 0 Dupes',
          },
          f57: {
            value: 'Photo unavailable',
          },
          f58: {
            value: 'In-App Camera',
          },
          f59: {
            value: 'Session: 1m 12s (< 2 min)',
          },
          f60: {
            value: 'EXIF Fresh • No Gallery',
          },
          f61: {
            value: 'Dist: 18m (< 100m client check)',
          },
          f62: {
            value: 'Accuracy: ±9m (≤ 30m client check)',
          },
          f63: {
            value: 'Client evidence advisory',
          },
          f64: {
            value: '+5 Flight Points',
          },
          f65: {
            value: '1st User/Place Contrib',
          },
          f66: {
            value: 'Pending Review',
          },
        },
        filters: {},
        categories: ['Pending Review'],
      },
      {
        id: 'TEST-AD10-003',
        variant: 2,
        fields: {
          f67: {
            value: 'TEST-MAP-003',
          },
          f68: {
            value: '44m ago',
          },
          f69: {
            value: '42.3615Â° N, 71.0910Â° W • Science Block',
          },
          f70: {
            value: 'Existing POI • Repeated Contrib',
          },
          f71: {
            value: 'Test Map Contributor',
          },
          f72: {
            value: '620 FP • 1 Prior Contrib',
          },
          f73: {
            value: 'Photo unavailable',
          },
          f74: {
            value: 'In-App Camera',
          },
          f75: {
            value: 'Session: 38s (< 2 min)',
          },
          f76: {
            value: 'EXIF Fresh • No Gallery',
          },
          f77: {
            value: 'Dist: 22m (< 100m client check)',
          },
          f78: {
            value: 'Accuracy: ±11m (≤ 30m client check)',
          },
          f79: {
            value: 'Client evidence advisory',
          },
          f80: {
            value: '0 FP (Duplicate Place)',
          },
          f81: {
            value: 'Photo Only • No Dupe FP',
          },
          f82: {
            value: 'Pending Review',
          },
        },
        filters: {},
        categories: ['Pending Review'],
      },
      {
        id: 'TEST-AD10-004',
        variant: 3,
        fields: {
          f83: {
            value: 'TEST-MAP-004',
          },
          f84: {
            value: '1h 05m ago',
          },
          f85: {
            value: '42.3550Â° N, 71.0870Â° W • South Meadow',
          },
          f86: {
            value: 'Geofence Violation (> 100m)',
          },
          f87: {
            value: 'Test Map Contributor',
          },
          f88: {
            value: '85 FP • 0 Dupes',
          },
          f89: {
            value: 'Photo unavailable',
          },
          f90: {
            value: 'In-App Camera',
          },
          f91: {
            value: 'Session: 1m 45s (< 2 min)',
          },
          f92: {
            value: 'EXIF Fresh • No Gallery',
          },
          f93: {
            value: 'Dist: 142m (> 100m Fail)',
          },
          f94: {
            value: 'Accuracy: ±16m (≤ 30m client check)',
          },
          f95: {
            value: 'Distance Breach',
          },
          f96: {
            value: '0 FP (Ineligible)',
          },
          f97: {
            value: 'Exceeds 100m Geofence',
          },
          f98: {
            value: 'Requires Action',
          },
        },
        filters: {},
        categories: ['Pending Review'],
      },
      {
        id: 'TEST-AD10-005',
        variant: 4,
        fields: {
          f99: {
            value: 'TEST-MAP-005',
          },
          f100: {
            value: '1h 22m ago',
          },
          f101: {
            value: '42.3590Â° N, 71.0925Â° W • Central Quad',
          },
          f102: {
            value: 'Accuracy Violation (> 30m)',
          },
          f103: {
            value: 'Test Map Contributor',
          },
          f104: {
            value: '210 FP • 0 Dupes',
          },
          f105: {
            value: 'Photo unavailable',
          },
          f106: {
            value: 'In-App Camera',
          },
          f107: {
            value: 'Session: 55s (< 2 min)',
          },
          f108: {
            value: 'EXIF Fresh • No Gallery',
          },
          f109: {
            value: 'Dist: 48m (< 100m client check)',
          },
          f110: {
            value: 'Accuracy: ±48m (> 30m Fail)',
          },
          f111: {
            value: 'Degraded GPS Fix',
          },
          f112: {
            value: '0 FP (Ineligible)',
          },
          f113: {
            value: 'GPS Accuracy > 30m',
          },
          f114: {
            value: 'Requires Action',
          },
        },
        filters: {},
        categories: ['Pending Review'],
      },
      {
        id: 'TEST-AD10-006',
        variant: 5,
        fields: {
          f115: {
            value: 'TEST-MAP-006',
          },
          f116: {
            value: '1h 55m ago',
          },
          f117: {
            value: '42.3620Â° N, 71.0960Â° W • East Green',
          },
          f118: {
            value: 'Unmarked POI • First Explorer Eligible',
          },
          f119: {
            value: 'Test Map Contributor',
          },
          f120: {
            value: '530 FP • 0 Dupes',
          },
          f121: {
            value: 'Photo unavailable',
          },
          f122: {
            value: 'In-App Camera',
          },
          f123: {
            value: 'Session: 35s (< 2 min)',
          },
          f124: {
            value: 'EXIF Fresh • No Gallery',
          },
          f125: {
            value: 'Dist: 22m (< 100m client check)',
          },
          f126: {
            value: 'Accuracy: ±11m (≤ 30m client check)',
          },
          f127: {
            value: 'Client evidence advisory',
          },
          f128: {
            value: 'â­ 15 FP potential (+5 +10)',
          },
          f129: {
            value: 'Earliest Timestamp',
          },
          f130: {
            value: 'Pending Review',
          },
        },
        filters: {},
        categories: ['Pending Review', 'First Explorer Candidates'],
      },
    ],
    authorizedModules: ['learning', 'hobbies', 'social'],
  },
};
