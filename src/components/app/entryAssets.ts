// Small clip (silk with the TapWash card, plays once and holds the last frame) and its first frame, embedded so no file is added to public/.
import { ENTRY_VIDEO_A } from "./entryVideoA";
import { ENTRY_VIDEO_B } from "./entryVideoB";
import { ENTRY_VIDEO_C, ENTRY_POSTER_B64 } from "./entryVideoC";

export const ENTRY_VIDEO_B64 = ENTRY_VIDEO_A + ENTRY_VIDEO_B + ENTRY_VIDEO_C;
export const ENTRY_POSTER_SRC = "data:image/jpeg;base64," + ENTRY_POSTER_B64;
