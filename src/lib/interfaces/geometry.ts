export interface IScreenPoint {
  x: number;
  y: number;
}

export interface IRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ISize {
  width: number;
  height: number;
}

export interface IVisibleViewport extends IRect {
  keyboardInset: number;
  isKeyboardOpen: boolean;
}
