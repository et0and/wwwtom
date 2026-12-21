const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow barrel files that only re-export other modules",
    },
    messages: {
      barrel:
        "Barrel file: this file only re-exports other modules. Import directly from the source module instead.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const body = node.body;
        if (body.length === 0) {
          return;
        }

        const isBarrel = body.every(
          (statement) =>
            statement.type === "ExportAllDeclaration" ||
            (statement.type === "ExportNamedDeclaration" && statement.source != null),
        );

        if (isBarrel) {
          context.report({ node, messageId: "barrel" });
        }
      },
    };
  },
};

export default rule;
