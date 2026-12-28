import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { commentRules } from "./eslint.comments.mjs";

const NO_GET_SESSION = {
  selector: "MemberExpression[property.name='getSession']",
  message: "getSession() doesn't verify the token: use getClaims().",
};

const NO_TIMERS = {
  selector: "CallExpression:matches([callee.name=/^set(Timeout|Interval)$/], [callee.property.name=/^set(Timeout|Interval)$/])",
  message: "No new timers without the project owner's approval (rules/code-structure.md).",
};

const FILES_WITH_TIMERS = [
  "app/\\(screen\\)/error.tsx",
  "components/ui/dialogs/confirm-dialog.tsx",
  "components/ui/unsaved-changes/dirtiness.ts",
  "features/import/checks/freshnessRequest.ts",
  "features/live/results/RoundResultsTable.tsx",
  "features/live/sound/venueSound.ts",
  "features/live/timing/useCountdown.ts",
  "features/live/useGameEvents.ts",
  "features/live/venue/FinalRankings.tsx",
  "features/live/venue/Finale.tsx",
  "features/live/venue/VenueScreen.tsx",
  "features/live/venueQuestion/useAnswerReveal.ts",
  "features/night-plan/review/FillRunning.tsx",
  "features/night-plan/review/ReviewSteps.tsx",
  "features/nights/export/exportFiles.ts",
  "features/nights/list/QuizNightBrowser.tsx",
  "features/play/answers/TextAnswer.tsx",
  "features/play/game/usePlayerView.ts",
  "features/question-bank/library/LibraryFilters.tsx",
  "features/question-bank/picker/useBankSearch.ts",
  "features/users/InviteForm.tsx",
  "lib/auth/host.ts",
];

const FILES_WITH_SECRET_KEY = [
  "features/account/actions.ts",
  "features/play/actions.ts",
  "features/users/actions.ts",
  "features/users/inviteActions.ts",
  "lib/ai/usage.ts",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }] },
  },
  {
    linterOptions: { noInlineConfig: true },
    plugins: { comments: commentRules },
    rules: {
      "comments/facts-only": "error",
      "no-restricted-syntax": ["error", NO_GET_SESSION, NO_TIMERS],
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["**/supabase/admin"],
          message: "The secret key bypasses row level security: use lib/supabase/server.",
        }],
      }],
    },
  },
  {
    files: [...FILES_WITH_SECRET_KEY, "**/*.test.{ts,tsx}"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["lib/database.types.ts"],
    rules: { "comments/facts-only": "off" },
  },
  {
    files: [...FILES_WITH_TIMERS, "**/*.test.{ts,tsx}", "tests/**", "lib/testing/**"],
    rules: { "no-restricted-syntax": ["error", NO_GET_SESSION] },
  },
  {
    files: [
      "features/legal/LegalContents.tsx",
      "features/live/venue/VenueScreen.tsx",
      "features/play/game/usePlayerView.ts",
      "features/question-bank/picker/useBankSearch.ts",
    ],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  {
    files: ["features/live/sound/useVenueSound.ts", "features/nights/create/NightDetailsForm.tsx"],
    rules: { "react-hooks/exhaustive-deps": "off" },
  },
  {
    files: ["features/live/venue/VenueLobby.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "test-results/**",
    "playwright-report/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
