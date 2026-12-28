const MAX_LENGTH = 140;
const FACT = /^\s*fact: \S/;
const TOOL_DIRECTIVE = /^\s*\*?\s*@(vitest-environment|type)\b/;

const factsOnly = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      banned: "No comments: use a name, a type or a test. An outside fact may be one line starting 'fact:' (rules/code-structure.md).",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const isShortFact = FACT.test(comment.value) && !comment.value.includes("\n") && comment.value.length <= MAX_LENGTH;
          if (!isShortFact && !TOOL_DIRECTIVE.test(comment.value)) {
            context.report({ loc: comment.loc, messageId: "banned" });
          }
        }
      },
    };
  },
};

export const commentRules = { rules: { "facts-only": factsOnly } };
