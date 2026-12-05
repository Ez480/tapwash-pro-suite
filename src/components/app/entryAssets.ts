// Entry screen assets: approved card face artwork (PNG) and the black silk curtain still.
import { CARD_CLEAN_B64 } from "./entryCardClean";
import { SB1 } from "./entrySilkP1";
import { SB2 } from "./entrySilkP2";

export const ENTRY_BG_SRC = "data:image/webp;base64," + [SB1, SB2].join("");
export const ENTRY_CARD_SRC = "data:image/png;base64," + CARD_CLEAN_B64;