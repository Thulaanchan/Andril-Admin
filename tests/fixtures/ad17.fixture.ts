// ISOLATED_AI_COMMUNICATION_PRESENTATION_ONLY. Synthetic design data; never operational authority.
import { ReviewView } from '../../src/app/shared/components/review-presentation/review-view';
export const AD17_FIXTURE: ReviewView = {
  status: 'ready',
  data: {
    screen: 'AD17',
    resourceId: null,
    fields: {
      f0: {
        value: '/',
      },
      f1: {
        value: 'Moderation Queues',
      },
      f2: {
        value: '/',
      },
      f3: {
        value: 'Chat & Live Moderation',
      },
      f4: {
        value: 'Chat & Live-Stream Moderation Console',
      },
      f5: {
        value: 'Channel Isolation: Enforced • Zero Unrestricted Browsing',
      },
      f6: {
        value: 'Inspect Active Incident',
      },
      f7: {
        value: '→',
      },
      f8: {
        value: 'Privacy & Surveillance Prohibition',
      },
      f9: {
        value: 'Section 03 & 08 Safeguards:',
      },
      f10: {
        value:
          'Administrative access, retention and review requirements depend on verified policy and resource authorization.',
      },
      f11: {
        value: 'Audit Rule • Section 08',
      },
      f12: {
        value: 'Chat Reports (24h)',
      },
      f13: {
        value: '31',
      },
      f14: {
        value: 'Active Excerpts ',
      },
      f15: {
        value: '22 Social match • 6 Learning • 3 Hobbies',
      },
      f16: {
        value: '12',
      },
      f17: {
        value: 'Live Feeds ',
      },
      f18: {
        value: 'Requires human entry before stream action',
      },
      f19: {
        value: '5',
      },
      f20: {
        value: '[PROPOSED DISPUTES]',
      },
      f21: {
        value: 'Metadata logs only • Audio recordings TBD',
      },
      f22: {
        value: '18m',
      },
      f23: {
        value: '[Design data]',
      },
      f24: {
        value: 'Target: <30m SLA [PROPOSED POLICY]',
      },
      f25: {
        value: 'Chat Misconduct Queue',
      },
      f26: {
        value: '31',
      },
      f27: {
        value: 'Live Stream Safety Flags',
      },
      f28: {
        value: '12',
      },
      f29: {
        value: 'Call Disputes [PROPOSED]',
      },
      f30: {
        value: '5',
      },
      f31: {
        value: 'Displaying',
      },
      f32: {
        value: '5 of 48',
      },
      f33: {
        value: 'Active Incidents ',
      },
    },
    rows: [
      {
        id: 'TEST-INCIDENT-001',
        variant: 0,
        fields: {
          f34: {
            value: 'TEST-INCIDENT-001',
          },
          f35: {
            value: '2026-11-07 10:48 UTC',
          },
          f36: {
            value: 'Direct Match Chat • Social',
          },
        },
        filters: {
          '0': ['1'],
          '1': ['1'],
          '2': ['2'],
        },
        categories: ['Chat Misconduct Queue'],
        module: 'social',
        channelKind: 'chat',
      },
      {
        id: 'TEST-INCIDENT-002',
        variant: 1,
        fields: {
          f37: {
            value: 'TEST-INCIDENT-002',
          },
          f38: {
            value: '2026-11-07 10:22 UTC',
          },
          f39: {
            value: 'Study Group Chat • Learning',
          },
        },
        filters: {
          '0': ['2'],
          '1': ['3'],
          '2': ['2'],
        },
        categories: ['Chat Misconduct Queue'],
        module: 'learning',
        channelKind: 'chat',
      },
      {
        id: 'TEST-INCIDENT-003',
        variant: 2,
        fields: {
          f40: {
            value: 'TEST-INCIDENT-003',
          },
          f41: {
            value: '2026-11-07 10:05 UTC',
          },
          f42: {
            value: 'Live Video Stream • Hobbies',
          },
        },
        filters: {
          '0': ['3'],
          '1': ['1'],
          '2': ['2'],
        },
        categories: ['Live Stream Safety Flags'],
        module: 'hobbies',
        channelKind: 'live-stream',
      },
      {
        id: 'TEST-INCIDENT-004',
        variant: 3,
        fields: {
          f43: {
            value: 'TEST-INCIDENT-004',
          },
          f44: {
            value: '2026-11-07 09:40 UTC',
          },
          f45: {
            value: 'Speed Match Chat • Social',
          },
        },
        filters: {
          '0': ['1'],
          '1': [],
          '2': ['2'],
        },
        categories: ['Chat Misconduct Queue'],
        module: 'social',
        channelKind: 'chat',
      },
      {
        id: 'TEST-INCIDENT-005',
        variant: 4,
        fields: {
          f46: {
            value: 'TEST-INCIDENT-005',
          },
          f47: {
            value: '2026-11-07 09:15 UTC',
          },
          f48: {
            value: '1-on-1 Voice Call • Social',
          },
        },
        filters: {
          '0': ['1'],
          '1': ['2'],
          '2': [],
        },
        categories: ['Call Disputes'],
        module: 'social',
        channelKind: 'call',
      },
    ],
    authorizedModules: ['learning', 'hobbies', 'social'],
  },
};
