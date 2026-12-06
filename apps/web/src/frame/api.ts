import {
  FrameStateSchema,
  GavinFrameStateSchema,
  type FrameState,
  type FrameStateUpdate,
  type GavinFrameState,
} from "@tom/schemas/frame-state";
import { GavinReplySchema, type GavinMood, type GavinReply } from "@tom/schemas/gavin";
import { fetchJson } from "~/data/adapter-json";

export const FRAME_STATE_QUERY_KEY = ["frame-state"] as const;

export const loadFrameState = (): Promise<FrameState> =>
  fetchJson(
    "/frame/state",
    undefined,
    FrameStateSchema,
    "The adapter returned an invalid frame state",
  );

export const saveFrameState = (update: FrameStateUpdate): Promise<FrameState> =>
  fetchJson(
    "/frame/state",
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    },
    FrameStateSchema,
    "The adapter returned an invalid frame state",
  );

export const setGavinMood = (mood: GavinMood): Promise<GavinFrameState> =>
  fetchJson(
    "/frame/gavin",
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mood }),
    },
    GavinFrameStateSchema,
    "The adapter returned an invalid Gavin state",
  );

export const askGavin = (transcript: string): Promise<GavinReply> =>
  fetchJson(
    "/gavin/respond",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    },
    GavinReplySchema,
    "The adapter returned an invalid Gavin reply",
  );
