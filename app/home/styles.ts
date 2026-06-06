import type { Theme } from "./theme";
import { makeMapStyles } from "./styles/map";
import { makeSheetStyles } from "./styles/sheet";
import { makeSidebarStyles } from "./styles/sidebar";
import { makeMenuStyles } from "./styles/menu";

export const makeStyles = (t: Theme) => ({
  ...makeMapStyles(t),
  ...makeSheetStyles(t),
  ...makeSidebarStyles(t),
  ...makeMenuStyles(t),
});
