import { For } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { Button } from "@tom/ui/button";
import { styles } from "./bookmarks.stylex";

type TagFilterProps = {
  tags: string[];
  selected: string | null;
  onSelect: (tag: string | null) => void;
};

/** "All" plus one chip per tag; the selected chip is the only primary one. */
export function TagFilter(props: TagFilterProps) {
  return (
    <div role="group" aria-label="Filter by tag" {...stylex.attrs(styles.tagRow)}>
      <Button
        size="sm"
        variant={props.selected === null ? "primary" : "secondary"}
        aria-pressed={props.selected === null ? "true" : "false"}
        onClick={() => props.onSelect(null)}
      >
        All
      </Button>
      <For each={props.tags}>
        {(tag) => (
          <Button
            size="sm"
            variant={props.selected === tag ? "primary" : "secondary"}
            aria-pressed={props.selected === tag ? "true" : "false"}
            onClick={() => props.onSelect(tag)}
          >
            {tag}
          </Button>
        )}
      </For>
    </div>
  );
}
