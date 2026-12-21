import { Schema } from "effect";
import { GuestbookEntrySchema, type GuestbookEntry } from "@tom/schemas/guestbook";
import entryFixtures from "../../fixtures/guestbook-entries.json" with { type: "json" };

export const entries: Array<GuestbookEntry> = [
  ...Schema.decodeSync(Schema.Array(GuestbookEntrySchema))(entryFixtures),
];
