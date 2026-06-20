import { fabric } from "fabric";

export interface FabricObjectWithMeta extends fabric.Object {
  id?: string;
  _label?: string;
  _isBase?: boolean;
}
