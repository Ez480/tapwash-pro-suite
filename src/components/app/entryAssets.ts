// Small clip (silk with the TapWash card), its sharp last frame and its first frame, embedded so no file is added to public/.
import { Q0 } from "./entryQ0";
import { Q1 } from "./entryQ1";
import { Q2 } from "./entryQ2";
import { Q3 } from "./entryQ3";
import { Q4 } from "./entryQ4";
import { Q5 } from "./entryQ5";
import { Q6 } from "./entryQ6";
import { Q7 } from "./entryQ7";
import { Q8 } from "./entryQ8";

const ALL = Q0 + Q1 + Q2 + Q3 + Q4 + Q5 + Q6 + Q7 + Q8;
const PARTS = ALL.split("|");

export const ENTRY_VIDEO_B64 = PARTS[0] ?? "";
export const ENTRY_LAST_SRC = "data:image/webp;base64," + (PARTS[1] ?? "");
export const ENTRY_POSTER_SRC = "data:image/webp;base64," + (PARTS[2] ?? "");
