import { fetchDiagramMap } from "./diagram-map.ts";
import { configureElements, serverPrefix } from "./host-config.ts";

/**
 * Imported before the elements: defining a tag draws every block already on the page, so the hooks must be set by then
 * or each block is drawn twice. A diagram's nodes and edges can be commented on, not only selected text.
 */
configureElements(serverPrefix(), { diagramMap: fetchDiagramMap });
