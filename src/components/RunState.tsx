"use client";

import { createContext, use } from "react";
import type { PublicEpisode } from "@/lib/types";

/**
 * The show's episodes as the page currently holds them, ticks included before the server has caught up. EpisodeBoard provides
 * it; the course figure and the pace dial in the header read it, so ticking an episode moves them at once. Null without a
 * board (a show with no episode list).
 */
const RunContext = createContext<PublicEpisode[] | null>(null);

export const RunProvider = RunContext;
export const useRunEpisodes = () => use(RunContext);
