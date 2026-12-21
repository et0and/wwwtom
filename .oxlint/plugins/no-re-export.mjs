const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow re-export statements mixed into files with other code",
    },
    messages: {
      reExport:
        "Unexpected re-export: import directly from the source module so imports stay easy to follow.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const body = node.body;

        const isReExport = (statement) =>
          statement.type === "ExportAllDeclaration" ||
          (statement.type === "ExportNamedDeclaration" && statement.source != null);

        const hasOtherCode = body.some((statement) => !isReExport(statement));

        if (!hasOtherCode) {
          return;
        }

        for (const statement of body) {
          if (isReExport(statement)) {
            context.report({ node: statement, messageId: "reExport" });
          }
        }
      },
    };
  },
};

export default rule;
