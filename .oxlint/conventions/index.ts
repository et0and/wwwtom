import { definePlugin } from "@oxlint/plugins";

import { domainLayout } from "./rules/domain-layout.ts";
import { noClassProp } from "./rules/no-class-prop.ts";
import { noClassName } from "./rules/no-classname.ts";
import { noConsole } from "./rules/no-console.ts";
import { noMapChildren } from "./rules/no-map-children.ts";
import { noTryStatement } from "./rules/no-try-statement.ts";
import { routeFileVerb } from "./rules/route-file-verb.ts";
import { solid2Only } from "./rules/solid-2-only.ts";
import { styleXAttrs } from "./rules/style-x-attrs.ts";
import { twoArgCreateEffect } from "./rules/two-arg-create-effect.ts";

/** Repo conventions that used to be prose in AGENTS.md. */
const conventionsPlugin = definePlugin({
  meta: { name: "conventions" },
  rules: {
    "domain-layout": domainLayout,
    "no-class-prop": noClassProp,
    "no-classname": noClassName,
    "no-console": noConsole,
    "no-map-children": noMapChildren,
    "no-try-statement": noTryStatement,
    "route-file-verb": routeFileVerb,
    "solid-2-only": solid2Only,
    "style-x-attrs": styleXAttrs,
    "two-arg-create-effect": twoArgCreateEffect,
  },
});

export default conventionsPlugin;
