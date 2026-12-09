import { createContext } from "react";

/**
 * True below the app's panel, which already holds the page's `main` landmark and the brand, so a
 * full-page message rendered there must not add its own.
 */
export const AppPanelContext = createContext(false);
