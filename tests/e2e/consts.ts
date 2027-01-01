import en from '@/locales/en.json';
import es from '@/locales/es.json';
import fr from '@/locales/fr.json';
import pt from '@/locales/pt.json';
import ro from '@/locales/ro.json';
import uk from '@/locales/uk.json';

import type { IE2ENodeSeed, IE2EPublicPage, IE2EScreenSize, IE2ETranslation } from './interfaces';

export const COPY = en;

export const COPY_UK = uk;

export const EXAMPLE_OPENING_SCENES: readonly (keyof typeof en.platform.onboarding.steps)[] = [
  'exampleIntro',
  'exampleHello',
  'exampleThread',
];

export const EXAMPLE_CANVAS_SCENES: readonly (keyof typeof en.platform.onboarding.steps)[] = [
  'exampleCapsule',
  'exampleBean',
  'exampleDoubt',
  'examplePayback',
  'exampleFilter',
  'exampleStale',
  'exampleDropFilter',
  'exampleWaste',
  'exampleDropCapsule',
  'exampleValid',
  'exampleAnswer',
  'exampleResolved',
  'exampleWrap',
];

export const EXAMPLE_MOVE_MS = 450;

export const E2E_AUTH_STATE_DIR = 'artifacts/e2e/auth';

export const E2E_ACCOUNT_DOMAIN = 'e2e.uniscept.test';

export const E2E_ACCOUNT_PASSWORD = 'Uniscept-E2E-1!';

export const E2E_ACCOUNT_PLAN = 'beta';

export const E2E_MAILPIT_URL = 'http://127.0.0.1:54324';

export const CANVAS_NODE_TYPE = 'canvas-node';

export const QUESTION_NODE_TYPE = 'question-node';

export const REFERENCE_NODE_TYPE = 'reference-node';

export const QUESTION_POSITION = { x: 460, y: 110 };

export const PREFERENCES_ENDPOINT = '/rest/v1/user_preferences';

export const ONBOARDING_ENDPOINT = '/rest/v1/user_onboarding';

export const NODE_SELECTOR = '.react-flow__node';

export const EDGE_SELECTOR = '.react-flow__edge';

export const PANE_SELECTOR = '.react-flow__pane';

export const VIEWPORT_SELECTOR = '.react-flow__viewport';

export const SELECTED_NODE_SELECTOR = `${NODE_SELECTOR}.selected`;

export const COMMENTS_PANEL_SELECTOR = '[data-tour="canvasCommentsPanel"]';

export const LANDING_WORLD_SELECTOR = '.landing-world';

export const LANDING_READY_SELECTOR = '.landing-world[data-world-ready]';

export const TOUR_CARD_SELECTOR = '[data-tour-card]';

export const SETTINGS_SECTIONS_SELECTOR = '[data-tour="settingsNav"]';

export const VISIBILITY_SECTION_SELECTOR = '[data-tour="workspaceSettingsVisibility"]';

export const TOUR_CARD_PARTS_SELECTOR = `${TOUR_CARD_SELECTOR} > *`;

export const SAVE_STATE_SELECTOR = '[data-canvas-save]';

export const SAVE_STATE_ATTRIBUTE = 'data-canvas-save';

export const SAVE_STATE_SAVED = 'saved';

export const CONTEXT_MENU_TIMEOUT_MS = 2_000;

export const CONTEXT_MENU_ATTEMPTS = 3;

export const LABEL_EDITOR_TIMEOUT_MS = 2_000;

export const LABEL_EDITOR_ATTEMPTS = 3;

export const EXPORT_TIMEOUT_MS = 30_000;

export const EXPORT_THREAD_NAME = 'Export thread';

export const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

export const REJECTED_EMAIL = `rejected@${E2E_ACCOUNT_DOMAIN}`;

export const NEW_PASSWORD = 'Uniscept-E2E-2!';

export const RESET_EMAIL_SUBJECT = 'Reset your Uniscept password';

export const RESET_EMAIL_SUBJECT_UK = 'Відновлення пароля Uniscept';

export const ONBOARDING_QUESTION = 'Do we ship on Friday?';

export const ONBOARDING_CLAIM = 'The release checklist is green';

export const DEFAULT_WORKSPACE_NAME = 'New Workspace';

export const SHARED_WORKSPACE_NAME = 'Invitation source';

export const LEFT_WORKSPACE_NAME = 'Shared lab';

export const OWN_THREAD_NAME = 'Own notes';

export const SIGNED_OUT_STATE = { cookies: [], origins: [] };

export const CUSTOM_ROLE_NAME = 'Reviewer';

export const SHORT_WINDOW = { width: 683, height: 320 };

export const LAPTOP_WINDOW = { width: 1366, height: 640 };

export const NARROWED_WINDOW = { width: 1024, height: 520 };

export const SMALL_LAPTOP_WINDOW = { width: 1024, height: 640 };

export const SHORT_LAPTOP_WINDOW = { width: 1024, height: 480 };

export const SCREEN_SIZES: readonly IE2EScreenSize[] = [
  { name: 'a narrow window', viewport: { width: 640, height: 360 } },
  { name: 'a laptop zoomed to 200%', viewport: SHORT_WINDOW },
  { name: 'a small laptop', viewport: SMALL_LAPTOP_WINDOW },
  { name: 'a laptop', viewport: LAPTOP_WINDOW },
  { name: 'an ultrawide monitor', viewport: { width: 3440, height: 1300 } },
];

export const SCREEN_SIZE_QUESTION = 'Should the team move to a four-day week?';

export const CENTER_TOLERANCE_PX = 1;

export const READABLE_CANVAS_ZOOM = 0.4;

export const OVERLAY_PROBE_INSET_PX = 6;

export const RAIL_EDGE_GAP_PX = 12;

export const OVERLAY_TOP_PX = 160;

export const SCROLL_TO_END_PX = 5000;

export const MIN_LIST_SHARE = 0.4;

export const LONG_THREAD_LIST: readonly string[] = Array.from({ length: 12 }, (_, index) => `Thread ${index + 1}`);

export const LONG_ROLE_LIST: readonly string[] = Array.from({ length: 12 }, (_, index) => `Role ${index + 1}`);

export const TRANSLATIONS: readonly IE2ETranslation[] = [
  { name: 'English', locale: 'en-US', copy: en },
  { name: 'Ukrainian', locale: 'uk-UA', copy: uk },
  { name: 'Romanian', locale: 'ro-RO', copy: ro },
  { name: 'French', locale: 'fr-FR', copy: fr },
  { name: 'Spanish', locale: 'es-ES', copy: es },
  { name: 'Portuguese', locale: 'pt-PT', copy: pt },
];

export const LOCALIZED_TRANSLATIONS: readonly IE2ETranslation[] = TRANSLATIONS.filter(({ copy }) => copy !== en);

export const PHONE_SCREEN = { width: 360, height: 640 };

export const BROWSER_PHONE_SCREEN = { width: 390, height: 664 };

export const LANDSCAPE_PHONE_SCREEN = { width: 640, height: 360 };

const UPRIGHT_PHONE: IE2EScreenSize = { name: 'a phone held upright', viewport: PHONE_SCREEN };

const LANDSCAPE_PHONE: IE2EScreenSize = { name: 'a phone on its side', viewport: LANDSCAPE_PHONE_SCREEN };

const UPRIGHT_TABLET: IE2EScreenSize = { name: 'a tablet held upright', viewport: { width: 744, height: 1133 } };

const LANDSCAPE_TABLET: IE2EScreenSize = { name: 'a tablet on its side', viewport: { width: 1024, height: 768 } };

const SMALL_TABLET: IE2EScreenSize = { name: 'a small tablet held upright', viewport: { width: 600, height: 960 } };

export const PHONE_SCREENS: readonly IE2EScreenSize[] = [UPRIGHT_PHONE, LANDSCAPE_PHONE];

export const BAR_SCREENS: readonly IE2EScreenSize[] = [...PHONE_SCREENS, SMALL_TABLET];

export const TABLET_SCREENS: readonly IE2EScreenSize[] = [UPRIGHT_TABLET, LANDSCAPE_TABLET];

export const MOBILE_SCREENS: readonly IE2EScreenSize[] = [...PHONE_SCREENS, ...TABLET_SCREENS];

export const UPRIGHT_SCREENS: readonly IE2EScreenSize[] = [UPRIGHT_PHONE, UPRIGHT_TABLET];

export const PUBLIC_PAGES: readonly IE2EPublicPage[] = [
  { name: 'landing page', path: '/', readHeading: (copy) => copy.landing.hero.title },
  { name: 'sign-in page', path: '/login', readHeading: (copy) => copy.auth.signIn.heading },
  { name: 'sign-up page', path: '/signup', readHeading: (copy) => copy.auth.signUp.planStep.heading },
  {
    name: 'forgotten password page',
    path: '/forgot-password',
    readHeading: (copy) => copy.auth.forgotPassword.heading,
  },
  { name: 'invitation page', path: '/join?token_hash=preview', readHeading: (copy) => copy.auth.join.heading },
  {
    name: 'confirmed account page',
    path: '/auth/confirmed',
    readHeading: (copy) => copy.auth.confirmed.heading,
  },
  {
    name: 'account step of the sign-up',
    path: '/signup',
    readHeading: (copy) => copy.auth.signUp.planStep.heading,
    readStep: ({ auth: { signUp } }) => ({
      button: signUp.planStep.continue,
      field: signUp.accountStep.inviteCode,
    }),
  },
];

export const IPHONE_TAG = '@iphone';

export const FIELD_SETTLE_TIMEOUT_MS = 500;

export const TAP_TARGET_SELECTOR =
  'a[href], button, input, select, textarea, [role="button"], [role="menuitem"], [role="switch"], [role="treeitem"]';

export const MIN_TAP_TARGET_PX = 44;

export const TAP_TARGET_TOLERANCE_PX = 0.5;

export const TEXT_FIELD_SELECTOR = 'input, textarea, [contenteditable="true"]';

export const HIDDEN_HINT_STYLE = '[data-placeholder]::before { visibility: hidden; }';

export const MIN_TOUCH_FONT_SIZE_PX = 16;

export const TOUCH_MOVE_STEPS = 12;

export const ROW_DRAG_STEPS = 12;

export const ROW_EDGE_PX = 4;

export const FINGER_STOP_MS = 100;

export const LANDING_SWIPE = { from: { x: 180, y: 560 }, to: { x: 180, y: 180 } };

export const LANDING_WHEEL_STEP_PX = 120;

export const LANDING_SCREEN_SELECTOR = '.landing-screen';

export const FINGER_TRAVEL_PX = 90;

export const PINCH_START_GAP_PX = 60;

export const PINCH_END_GAP_PX = 220;

export const FINGER_REST_MS = 650;

export const HALF_ZOOM = 50;

export const EMPTY_CANVAS_EDGE = { x: 0.04, y: 0.5 };

export const EMPTY_CANVAS_UNDER_QUESTION = { x: 0.3, y: 0.66 };

export const EMPTY_CANVAS_BOTTOM = { x: 0.5, y: 0.85 };

export const MOBILE_QUESTION = 'Why do people leave?';

export const MOBILE_LOW_CANVAS_POINT = { x: 200, y: 500 };

export const TOOL_SHEET_ITEMS = 15;

export const TOOL_SHEET_GAP_PX = 24;

export const EVEN_BAR_SPREAD = 0.9;

export const PHONE_BAR_LABELS: readonly string[] = [
  COPY.platform.canvas.tools.items.undo.label,
  COPY.platform.canvas.tools.items.redo.label,
  COPY.platform.canvas.tools.items.addNode.label,
  COPY.platform.canvas.tools.items.connect.label,
  COPY.platform.canvas.bar.tools,
];

export const PHONE_HEADER_HEIGHT_PX = 48;

export const LONG_THREAD_NAME = 'Why do customers leave after the first month of the trial';

export const MOBILE_CAUSE: IE2ENodeSeed = { label: 'Slow first run', x: 460, y: 300 };

export const MOBILE_EFFECT: IE2ENodeSeed = { label: 'Nobody comes back', x: 500, y: 440 };

export const MOBILE_TALL_NODE: IE2ENodeSeed = {
  label: Array.from({ length: 14 }, (_, index) => `Reason ${index + 1}`).join('\n'),
  x: 460,
  y: 300,
};

export const SETTINGS_SECTION_KEYS: readonly (keyof typeof en.platform.settings.sections)[] = [
  'profile',
  'security',
  'notifications',
  'appearance',
  'editor',
  'plan',
];

export const DENSE_SETTINGS_SECTION_KEYS: typeof SETTINGS_SECTION_KEYS = ['profile'];

const WORKSPACE_SETTINGS_SECTION_KEYS: readonly (keyof typeof en.platform.workspaceSettings.sections)[] = [
  'general',
  'members',
  'roles',
  'visibility',
];

export const DENSE_WORKSPACE_SETTINGS_SECTION_KEYS: typeof WORKSPACE_SETTINGS_SECTION_KEYS = ['members'];

export const VALID_CLAIM: IE2ENodeSeed = {
  label: 'Fewer meetings leave more focus time',
  x: 420,
  y: 320,
  status: 'valid',
};

export const OPEN_CLAIM: IE2ENodeSeed = { label: 'Customer support needs cover on all five days', x: 760, y: 320 };

export const SALARY_REVIEW: IE2ENodeSeed = {
  label: 'Salary review',
  richLabel: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Salary review', marks: [{ type: 'bold' }] }] }],
  },
  x: 460,
  y: 440,
};

const FINDINGS_TITLE = 'What the interviews say';

const FINDINGS = Array.from({ length: 14 }, (_, index) => `Finding ${index + 1}`);

export const LONG_FINDINGS: IE2ENodeSeed = {
  label: [FINDINGS_TITLE, ...FINDINGS].join('\n'),
  richLabel: {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: FINDINGS_TITLE, marks: [{ type: 'bold' }] }] },
      {
        type: 'bulletList',
        content: FINDINGS.map((text) => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
        })),
      },
    ],
  },
  x: 460,
  y: 440,
};

export const SETTINGS_SCREENS = [
  { ...UPRIGHT_PHONE, sections: SETTINGS_SECTION_KEYS, workspaceSections: WORKSPACE_SETTINGS_SECTION_KEYS },
  {
    ...LANDSCAPE_PHONE,
    sections: DENSE_SETTINGS_SECTION_KEYS,
    workspaceSections: DENSE_WORKSPACE_SETTINGS_SECTION_KEYS,
  },
];
