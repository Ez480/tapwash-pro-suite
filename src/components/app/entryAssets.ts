// Entry screen assets: card face taken from the ad video, black silk curtain still.
import { CB1 } from "./entryCardP1";
import { CB2 } from "./entryCardP2";
import { CB3 } from "./entryCardP3";
import { CB4 } from "./entryCardP4";
import { CB5 } from "./entryCardP5";
import { SB1 } from "./entrySilkP1";
import { SB2 } from "./entrySilkP2";

export const ENTRY_BG_SRC = "data:image/webp;base64," + [SB1, SB2].join("");
export const ENTRY_CARD_SRC = "data:image/webp;base64," + [CB1, CB2, CB3, CB4, CB5].join("");