declare module "react-signature-canvas" {
  import * as React from "react"

  export interface SignatureCanvasProps {
    penColor?: string
    backgroundColor?: string
    canvasProps?: React.CanvasHTMLAttributes<HTMLCanvasElement>
    clearOnResize?: boolean
    velocityFilterWeight?: number
    minWidth?: number
    maxWidth?: number
    dotSize?: number | (() => number)
    throttle?: number
    onBegin?: (event: Event) => void
    onEnd?: (event: Event) => void
  }

  export default class SignatureCanvas extends React.Component<SignatureCanvasProps> {
    clear(): void
    isEmpty(): boolean
    fromDataURL(dataUrl: string, options?: any): void
    toDataURL(type?: string, encoderOptions?: number): string
    getCanvas(): HTMLCanvasElement
    getTrimmedCanvas(): HTMLCanvasElement
  }
}
