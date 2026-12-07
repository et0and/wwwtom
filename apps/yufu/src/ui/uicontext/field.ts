/** What a field hands its control: spread it on a native control, or pass it as a control's `field`. */
export type FieldControlAttrs = {
  readonly id: string;
  readonly "aria-describedby": string | undefined;
  readonly "aria-invalid": "true" | undefined;
  readonly "aria-required"?: "true" | undefined;
  /** set for a group, which its label names by id */
  readonly "aria-labelledby"?: string | undefined;
};
