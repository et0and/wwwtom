import type { CompositeAction, CompositeStep, RunStep, Script, UsesStep, Workflow } from "./model";

export type WorkflowDefinition = {
  readonly kind: "workflow";
  readonly path: string;
  readonly workflow: Workflow;
};

export type ActionDefinition = {
  readonly kind: "action";
  readonly path: string;
  readonly action: CompositeAction;
};

export type Definition = WorkflowDefinition | ActionDefinition;

export const workflow = (name: string, definition: Workflow): WorkflowDefinition => ({
  kind: "workflow",
  path: `.github/workflows/${name}.yml`,
  workflow: definition,
});

export const compositeAction = (name: string, definition: CompositeAction): ActionDefinition => ({
  kind: "action",
  path: `.github/actions/${name}/action.yml`,
  action: definition,
});

export const step = <S extends RunStep | UsesStep | CompositeStep>(input: S): S => input;

export const run = (name: string, command: Script): RunStep => ({
  name,
  run: command,
});
