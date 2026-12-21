import type { Expression } from "./model";

export const ex = (body: string): Expression => `\${{ ${body} }}` as Expression;
