const SHAPE_TYPES = new Set([
  'TSTypeAliasDeclaration',
  'TSInterfaceDeclaration',
  'TSEnumDeclaration',
  'ClassDeclaration',
]);

const unwrapExport = (node) =>
  node.type === 'ExportNamedDeclaration' && node.declaration
    ? node.declaration
    : node;

const unwrapAssertion = (node) =>
  node?.type === 'TSAsExpression' || node?.type === 'TSSatisfiesExpression'
    ? unwrapAssertion(node.expression)
    : node;

const isShape = (node) =>
  SHAPE_TYPES.has(node.type) ||
  (node.type === 'VariableDeclaration' &&
    node.declarations.some(
      ({ init }) => unwrapAssertion(init)?.type === 'ObjectExpression',
    ));

const isDeclaration = (node) =>
  isShape(node) ||
  node.type === 'VariableDeclaration' ||
  node.type === 'FunctionDeclaration';

const noComments = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      comment: '주석을 추가하지 않는다. .claude/rules/no-comments.md 참고.',
    },
  },
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.type === 'Shebang') continue;
        context.report({ loc: comment.loc, messageId: 'comment' });
      }
    },
  }),
};

const blankLineBetweenShapes = {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: {
      blankLine:
        '바로 위 선언과 한 줄 띄운다. .claude/rules/blank-line-between-declarations.md 참고.',
    },
  },
  create: (context) => ({
    Program({ body }) {
      body.slice(1).forEach((node, index) => {
        const previous = body[index];
        const pair = [previous, node].map(unwrapExport);
        if (!pair.every(isDeclaration) || !pair.some(isShape)) return;

        const next = context.sourceCode.getTokenAfter(previous, {
          includeComments: true,
        });
        if (next.loc.start.line - previous.loc.end.line > 1) return;

        context.report({
          node,
          messageId: 'blankLine',
          fix: (fixer) => fixer.insertTextAfter(previous, '\n'),
        });
      });
    },
  }),
};

export default {
  rules: {
    'no-comments': noComments,
    'blank-line-between-shapes': blankLineBetweenShapes,
  },
};
