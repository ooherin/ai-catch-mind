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

const isExhaustiveCheckCall = (node) =>
  node?.type === 'CallExpression' &&
  node.callee.type === 'Identifier' &&
  node.callee.name === 'exhaustiveCheck';

const callsExhaustiveCheck = ({ consequent }) => {
  const statements =
    consequent.length === 1 && consequent[0].type === 'BlockStatement'
      ? consequent[0].body
      : consequent;
  const [first] = statements;
  return (
    (first?.type === 'ReturnStatement' &&
      isExhaustiveCheckCall(first.argument)) ||
    (first?.type === 'ExpressionStatement' &&
      isExhaustiveCheckCall(first.expression))
  );
};

const exhaustiveSwitch = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      exhaustiveCheck:
        'switch의 default에서 exhaustiveCheck를 호출한다. .claude/rules/exhaustive-switch.md 참고.',
    },
  },
  create: (context) => ({
    SwitchStatement(node) {
      const defaultCase = node.cases.find(({ test }) => test === null);
      if (defaultCase && callsExhaustiveCheck(defaultCase)) return;

      context.report({
        node: defaultCase ?? node,
        messageId: 'exhaustiveCheck',
      });
    },
  }),
};

const isTopLevelConst = (node) =>
  node.type === 'VariableDeclaration' &&
  node.kind === 'const' &&
  (node.parent.type === 'Program' ||
    (node.parent.type === 'ExportNamedDeclaration' &&
      node.parent.parent.type === 'Program'));

const isTopLevelConstAnnotation = (context, node) => {
  const ancestors = context.sourceCode.getAncestors(node);
  const declarator = ancestors.findLast(
    ({ type }) => type === 'VariableDeclarator',
  );
  return (
    declarator !== undefined &&
    isTopLevelConst(declarator.parent) &&
    ancestors.includes(declarator.id)
  );
};

const noReadonly = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      readonly: 'readonly를 쓰지 않는다. .claude/rules/no-readonly.md 참고.',
    },
  },
  create: (context) => {
    const reportReadonly = (node) => {
      if (isTopLevelConstAnnotation(context, node)) return;

      context.report({ node, messageId: 'readonly' });
    };
    return {
      'TSPropertySignature[readonly=true]': reportReadonly,
      'TSIndexSignature[readonly=true]': reportReadonly,
      'TSParameterProperty[readonly=true]': reportReadonly,
      'PropertyDefinition[readonly=true]': reportReadonly,
      'TSTypeOperator[operator="readonly"]': reportReadonly,
    };
  },
};

const EXIT_TYPES = new Set([
  'ReturnStatement',
  'ThrowStatement',
  'ContinueStatement',
  'BreakStatement',
]);

const endsWithExit = (node) =>
  node?.type === 'BlockStatement'
    ? endsWithExit(node.body.at(-1))
    : EXIT_TYPES.has(node?.type);

const isGuard = (node) =>
  node.type === 'IfStatement' &&
  !node.alternate &&
  endsWithExit(node.consequent);

const blankLineAfterGuard = {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: {
      blankLine:
        '조기 종료 뒤에 한 줄 띄운다. .claude/rules/blank-line-after-guard.md 참고.',
    },
  },
  create: (context) => {
    const checkStatements = (statements) => {
      statements.slice(1).forEach((node, index) => {
        const previous = statements[index];
        if (!isGuard(previous) || isGuard(node)) return;

        const next = context.sourceCode.getTokenAfter(previous, {
          includeComments: true,
        });
        const lineGap = next.loc.start.line - previous.loc.end.line;
        if (lineGap > 1) return;

        context.report({
          node,
          messageId: 'blankLine',
          fix: (fixer) =>
            fixer.insertTextAfter(previous, '\n'.repeat(2 - lineGap)),
        });
      });
    };
    return {
      Program: ({ body }) => checkStatements(body),
      BlockStatement: ({ body }) => checkStatements(body),
      SwitchCase: ({ consequent }) => checkStatements(consequent),
    };
  },
};

export default {
  rules: {
    'no-comments': noComments,
    'blank-line-between-shapes': blankLineBetweenShapes,
    'exhaustive-switch': exhaustiveSwitch,
    'no-readonly': noReadonly,
    'blank-line-after-guard': blankLineAfterGuard,
  },
};
