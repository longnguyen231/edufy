"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as PointerEventReact
} from "react"
import { Document, Page, pdfjs } from "react-pdf"

pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`

if (typeof window !== "undefined" && pdfjs.GlobalWorkerOptions) {
  pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
}

export type ToaDoTrenTrang = {
  pageNumber: number
  x: number
  y: number
}

export type ThongTinThayDoiChuKy = ToaDoTrenTrang & {
  widthRatio: number
  heightRatio: number
  pageWidth: number
  pageHeight: number
}

type KichThuocKhung = {
  width: number
  height: number
}

type PDFSignatureCanvasCoreProps = {
  pdfUrl: string
  signatureDataUrl: string | null
  onPositionChange?: (thongTin: ThongTinThayDoiChuKy) => void
  initialPosition?: ToaDoTrenTrang | null
  signatureWidthRatio?: number
  className?: string
}

const ZOOM_STEP = 0.2
const MIN_ZOOM = 0.6
const MAX_ZOOM = 3
const PAGE_GAP_PX = 24

type SignaturePixelBox = {
  left: number
  top: number
  width: number
  height: number
}

export default function PDFSignatureCanvasCore({
  pdfUrl,
  signatureDataUrl,
  onPositionChange,
  initialPosition,
  signatureWidthRatio = 0.25,
  className = ""
}: PDFSignatureCanvasCoreProps) {
  const viewerRef = useRef<HTMLDivElement | null>(null)
  const pageLayerRef = useRef<HTMLDivElement | null>(null)
  const pageOriginalSizesRef = useRef<Record<number, KichThuocKhung>>({})
  const pageSizesRef = useRef<Record<number, KichThuocKhung>>({})
  const signatureDragOffsetRef = useRef({ x: 0, y: 0 })
  const signatureAspectRatioRef = useRef(1)
  const draggingRef = useRef(false)
  const hasInitialisedSignatureRef = useRef(false)
  const signaturePositionRef = useRef<ToaDoTrenTrang | null>(initialPosition ?? null)
  const pendingInitialPositionRef = useRef<ToaDoTrenTrang | null>(initialPosition ?? null)

  const [numPages, setNumPages] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [viewerWidth, setViewerWidth] = useState<number>(0)
  const [pageSizesState, setPageSizesState] = useState<Record<number, KichThuocKhung>>({})
  const [signaturePosition, setSignaturePosition] = useState<ToaDoTrenTrang | null>(initialPosition ?? null)
  const [signatureWidthRatioState, setSignatureWidthRatioState] = useState(signatureWidthRatio)
  const [isSignatureLoaded, setIsSignatureLoaded] = useState(false)

  useEffect(() => {
    if (!viewerRef.current || typeof ResizeObserver === "undefined") {
      return
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) {
        return
      }
      setViewerWidth(entry.contentRect.width)
    })

    observer.observe(viewerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    signatureAspectRatioRef.current = 1
    setIsSignatureLoaded(false)
  }, [signatureDataUrl])

  useEffect(() => {
    pendingInitialPositionRef.current = initialPosition ?? null
    if (!initialPosition) {
      setSignaturePosition(null)
      signaturePositionRef.current = null
    }
    hasInitialisedSignatureRef.current = false
  }, [initialPosition])

  useEffect(() => {
    setSignatureWidthRatioState(signatureWidthRatio)
  }, [signatureWidthRatio])

  const recalcPageSizes = useCallback(() => {
    if (!viewerWidth) {
      return
    }

    const width = viewerWidth * zoom
    if (!width) {
      return
    }

    const newSizes: Record<number, KichThuocKhung> = {}

    for (const [pageKey, originalSize] of Object.entries(pageOriginalSizesRef.current)) {
      const pageNumber = Number(pageKey)
      if (!originalSize.width) {
        continue
      }

      const height = width * (originalSize.height / originalSize.width)
      newSizes[pageNumber] = { width, height }
    }

    pageSizesRef.current = newSizes
    setPageSizesState(newSizes)
  }, [viewerWidth, zoom])

  useEffect(() => {
    recalcPageSizes()
  }, [recalcPageSizes])

  const getPageSize = useCallback(
    (pageNumber: number): KichThuocKhung | null => {
      const cached = pageSizesRef.current[pageNumber]
      if (cached && cached.width && cached.height) {
        return cached
      }

      const original = pageOriginalSizesRef.current[pageNumber]
      if (!original || !viewerWidth) {
        return cached ?? null
      }

      const width = viewerWidth * zoom
      if (!width || !original.width) {
        return cached ?? null
      }

      const height = width * (original.height / original.width)
      return { width, height }
    },
    [viewerWidth, zoom]
  )

  const getPageOffsetTop = useCallback(
    (pageNumber: number) => {
      if (pageNumber <= 1) {
        return 0
      }

      let offset = 0
      for (let trang = 1; trang < pageNumber; trang += 1) {
        const size = getPageSize(trang)
        if (!size) {
          continue
        }
        offset += size.height
        offset += PAGE_GAP_PX
      }

      return offset
    },
    [getPageSize]
  )

  const documentSize = useMemo(() => {
    const width = viewerWidth ? viewerWidth * zoom : 0
    if (!numPages) {
      return { width, height: 0 }
    }

    let height = 0
    for (let trang = 1; trang <= numPages; trang += 1) {
      const size = pageSizesState[trang] ?? getPageSize(trang)
      if (size) {
        height += size.height
      }
      if (trang < numPages) {
        height += PAGE_GAP_PX
      }
    }

    return { width, height }
  }, [getPageSize, numPages, pageSizesState, viewerWidth, zoom])

  const signaturePixelSize = useMemo(() => {
    if (!isSignatureLoaded || !documentSize.width) {
      return { width: 0, height: 0 }
    }

    const width = documentSize.width * signatureWidthRatioState
    const height = width / signatureAspectRatioRef.current
    return { width, height }
  }, [documentSize.width, isSignatureLoaded, signatureWidthRatioState])

  useEffect(() => {
    if (!isSignatureLoaded || !documentSize.height || !documentSize.width) {
      return
    }

    const width = documentSize.width * signatureWidthRatioState
    const height = width / signatureAspectRatioRef.current
    if (height > documentSize.height) {
      const ratioMoi = signatureWidthRatioState * (documentSize.height / height)
      if (Math.abs(ratioMoi - signatureWidthRatioState) > 0.0001) {
        setSignatureWidthRatioState(ratioMoi)
      }
    }
  }, [documentSize.height, documentSize.width, isSignatureLoaded, signatureWidthRatioState])

  const convertInitialPosition = useCallback(
    (viTri: ToaDoTrenTrang): ToaDoTrenTrang | null => {
      if (!numPages) {
        return null
      }

      const clamp = (giaTri: number) => Math.min(Math.max(giaTri, 0), 1)
      const page = Number.isFinite(viTri.pageNumber) ? Math.round(viTri.pageNumber) : 1
      const pageNumber = Math.min(Math.max(page, 1), numPages)

      return {
        pageNumber,
        x: clamp(viTri.x),
        y: clamp(viTri.y)
      }
    },
    [numPages]
  )

  const signaturePixelPosition = useMemo<SignaturePixelBox | null>(() => {
    if (!signaturePixelSize.width || !signaturePixelSize.height) {
      return null
    }

    const viTri = signaturePosition ?? signaturePositionRef.current
    if (!viTri) {
      return null
    }

    const pageSize = getPageSize(viTri.pageNumber)
    if (!pageSize) {
      return null
    }

    const offsetTop = getPageOffsetTop(viTri.pageNumber)

    const left = viTri.x * pageSize.width
    const top = offsetTop + viTri.y * pageSize.height

    return {
      left,
      top,
      width: signaturePixelSize.width,
      height: signaturePixelSize.height
    }
  }, [getPageOffsetTop, getPageSize, signaturePixelSize.height, signaturePixelSize.width, signaturePosition])

  const updateSignaturePosition = useCallback(
    (left: number, top: number) => {
      if (!signaturePixelSize.width || !signaturePixelSize.height) {
        return null
      }

      if (!numPages) {
        return null
      }

      let pageNumber = 1
      let pageSize: KichThuocKhung | null = null
      let pageOffsetTop = 0

      for (let trang = 1; trang <= numPages; trang += 1) {
        const kichThuoc = getPageSize(trang)
        if (!kichThuoc) {
          continue
        }
        const offsetTop = getPageOffsetTop(trang)
        const bottom = offsetTop + kichThuoc.height

        pageNumber = trang
        pageSize = kichThuoc
        pageOffsetTop = offsetTop

        if (top < bottom || trang === numPages) {
          break
        }
      }

      if (!pageSize) {
        return null
      }

      const maxLeft = Math.max(0, pageSize.width - signaturePixelSize.width)
      const clampedLeft = Math.min(Math.max(0, left), maxLeft)

      const localTop = top - pageOffsetTop
      const maxTopLocal = Math.max(0, pageSize.height - signaturePixelSize.height)
      const clampedLocalTop = Math.min(Math.max(0, localTop), maxTopLocal)

      const relativePosition: ToaDoTrenTrang = {
        pageNumber,
        x: pageSize.width ? clampedLeft / pageSize.width : 0,
        y: pageSize.height ? clampedLocalTop / pageSize.height : 0
      }

      setSignaturePosition(relativePosition)
      signaturePositionRef.current = relativePosition
      return relativePosition
    },
    [getPageOffsetTop, getPageSize, numPages, signaturePixelSize.height, signaturePixelSize.width]
  )

  const emitPositionChange = useCallback(
    (viTri: ToaDoTrenTrang | null) => {
      if (!onPositionChange) {
        return
      }
      if (!viTri) {
        return
      }
      const pageSize = getPageSize(viTri.pageNumber)
      if (!pageSize) {
        return
      }
      const pageOriginal = pageOriginalSizesRef.current[viTri.pageNumber] ?? pageSize
      if (!signaturePixelSize.width || !signaturePixelSize.height) {
        return
      }

      const widthRatio = pageSize.width ? signaturePixelSize.width / pageSize.width : 0
      const heightRatio = pageSize.height ? signaturePixelSize.height / pageSize.height : 0

      onPositionChange({
        pageNumber: viTri.pageNumber,
        x: Math.min(Math.max(viTri.x, 0), 1),
        y: Math.min(Math.max(viTri.y, 0), 1),
        widthRatio,
        heightRatio,
        pageWidth: pageOriginal.width,
        pageHeight: pageOriginal.height
      })
    },
    [getPageSize, onPositionChange, signaturePixelSize.height, signaturePixelSize.width]
  )

    useEffect(() => {
    if (!pendingInitialPositionRef.current) {
      return
    }

    if (!numPages) {
      return
    }

    const viTriMoi = convertInitialPosition(pendingInitialPositionRef.current)
    if (!viTriMoi) {
      return
    }

    setSignaturePosition(viTriMoi)
    signaturePositionRef.current = viTriMoi
    hasInitialisedSignatureRef.current = true
    pendingInitialPositionRef.current = null
    emitPositionChange(viTriMoi)
  }, [convertInitialPosition, emitPositionChange, numPages])

  useEffect(() => {
    if (!signatureDataUrl || !isSignatureLoaded) {
      return
    }
    if (hasInitialisedSignatureRef.current) {
      return
    }
    if (!signaturePixelSize.width || !signaturePixelSize.height) {
      return
    }
    if (!numPages) {
      return
    }

    const firstPageSize = getPageSize(1)
    if (!firstPageSize) {
      return
    }

    const left = Math.max(0, (firstPageSize.width - signaturePixelSize.width) / 2)
    const topLocal = Math.max(0, (firstPageSize.height - signaturePixelSize.height) / 2)

    const centeredPosition: ToaDoTrenTrang = {
      pageNumber: 1,
      x: firstPageSize.width ? left / firstPageSize.width : 0,
      y: firstPageSize.height ? topLocal / firstPageSize.height : 0
    }

    setSignaturePosition(centeredPosition)
    signaturePositionRef.current = centeredPosition
    hasInitialisedSignatureRef.current = true
    emitPositionChange(centeredPosition)
  }, [emitPositionChange, getPageSize, isSignatureLoaded, numPages, signatureDataUrl, signaturePixelSize.height, signaturePixelSize.width])

  const getPointerWithinDocument = useCallback((suKien: PointerEventReact<Element>) => {
    if (!pageLayerRef.current || !viewerRef.current) {
      return null
    }

    const layerRect = pageLayerRef.current.getBoundingClientRect()
    const scrollLeft = viewerRef.current.scrollLeft
    const scrollTop = viewerRef.current.scrollTop

    return {
      x: suKien.clientX - layerRect.left + scrollLeft,
      y: suKien.clientY - layerRect.top + scrollTop
    }
  }, [])

  const handleSignaturePointerDown = useCallback(
    (suKien: PointerEventReact<HTMLImageElement>) => {
      if (!signatureDataUrl) {
        return
      }
      if (!signaturePixelSize.width || !signaturePixelSize.height) {
        return
      }

      const viTri = signaturePositionRef.current ?? signaturePosition
      if (!viTri) {
        return
      }

      const pointer = getPointerWithinDocument(suKien)
      if (!pointer) {
        return
      }

      const pageSize = getPageSize(viTri.pageNumber)
      if (!pageSize) {
        return
      }
      const offsetTop = getPageOffsetTop(viTri.pageNumber)

      suKien.preventDefault()

      const currentLeft = viTri.x * pageSize.width
      const currentTop = offsetTop + viTri.y * pageSize.height

      signatureDragOffsetRef.current = {
        x: pointer.x - currentLeft,
        y: pointer.y - currentTop
      }

      draggingRef.current = true
      try {
        suKien.currentTarget.setPointerCapture(suKien.pointerId)
      } catch {
        /* bỏ qua nếu trình duyệt không hỗ trợ */
      }
    },
    [getPageOffsetTop, getPageSize, getPointerWithinDocument, signatureDataUrl, signaturePixelSize.height, signaturePixelSize.width, signaturePosition]
  )

  const handleSignaturePointerMove = useCallback(
    (suKien: PointerEventReact<HTMLImageElement>) => {
      if (!draggingRef.current) {
        return
      }

      const pointer = getPointerWithinDocument(suKien)
      if (!pointer) {
        return
      }

      suKien.preventDefault()

      const left = pointer.x - signatureDragOffsetRef.current.x
      const top = pointer.y - signatureDragOffsetRef.current.y

      updateSignaturePosition(left, top)
    },
    [getPointerWithinDocument, updateSignaturePosition]
  )

  const stopDragging = useCallback((suKien: PointerEventReact<HTMLImageElement>) => {
    if (!draggingRef.current) {
      return false
    }

    draggingRef.current = false
    try {
      suKien.currentTarget.releasePointerCapture(suKien.pointerId)
    } catch {
      /* bỏ qua nếu trình duyệt không hỗ trợ */
    }
    return true
  }, [])

  const handleSignaturePointerUp = useCallback(
    (suKien: PointerEventReact<HTMLImageElement>) => {
      if (!stopDragging(suKien)) {
        return
      }

      emitPositionChange(signaturePositionRef.current)
    },
    [emitPositionChange, stopDragging]
  )

  const handleSignaturePointerCancel = useCallback(
    (suKien: PointerEventReact<HTMLImageElement>) => {
      if (!stopDragging(suKien)) {
        return
      }

      emitPositionChange(signaturePositionRef.current)
    },
    [emitPositionChange, stopDragging]
  )

  const handleDocumentPointerDown = useCallback(
    (suKien: PointerEventReact<HTMLDivElement>) => {
      if (!signatureDataUrl || !isSignatureLoaded) {
        return
      }
      if (!signaturePixelSize.width || !signaturePixelSize.height) {
        return
      }
      if (!numPages) {
        return
      }
      if (suKien.button !== 0 && suKien.pointerType !== "touch" && suKien.pointerType !== "pen") {
        return
      }

      const target = suKien.target as HTMLElement | null
      if (target?.closest('[data-chu-ky="true"]')) {
        return
      }

      const pointer = getPointerWithinDocument(suKien)
      if (!pointer) {
        return
      }

      suKien.preventDefault()

      const left = pointer.x - signaturePixelSize.width / 2
      const top = pointer.y - signaturePixelSize.height / 2

      const ketQua = updateSignaturePosition(left, top)
      emitPositionChange(ketQua)
    },
    [emitPositionChange, getPointerWithinDocument, isSignatureLoaded, numPages, signatureDataUrl, signaturePixelSize.height, signaturePixelSize.width, updateSignaturePosition]
  )

  const handleDocumentLoadSuccess = useCallback((doc: { numPages: number }) => {
    setNumPages(doc.numPages)
  }, [])

  const handlePageLoadSuccess = useCallback(
    (pageNumber: number) => (page: { width: number; height: number }) => {
      pageOriginalSizesRef.current[pageNumber] = { width: page.width, height: page.height }
      recalcPageSizes()
    },
    [recalcPageSizes]
  )

  const handleZoomIn = () => setZoom((giaTri) => Math.min(giaTri + ZOOM_STEP, MAX_ZOOM))
  const handleZoomOut = () => setZoom((giaTri) => Math.max(giaTri - ZOOM_STEP, MIN_ZOOM))

  const trangDuocSinh = useMemo(() => Array.from({ length: numPages }, (_, index) => index + 1), [numPages])

  const coTheHienChuKy = Boolean(signatureDataUrl && signaturePixelPosition && signaturePixelSize.width > 0 && signaturePixelSize.height > 0)

  const pageWidth = documentSize.width > 0 ? documentSize.width : undefined

  return (
    <div className={`flex flex-col gap-4 ${className}`.trim()}>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            −
          </button>
          <span className="min-w-[3rem] text-center text-sm text-slate-600">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            +
          </button>
        </div>
      </div>

      <div
        ref={viewerRef}
        className="relative w-full overflow-auto rounded-lg border border-slate-200 bg-slate-100"
        style={{ maxHeight: "75vh" }}
      >
        <div
          ref={pageLayerRef}
          onPointerDown={handleDocumentPointerDown}
          className="relative mx-auto"
          style={{
            width: documentSize.width ? `${documentSize.width}px` : "100%",
            minHeight: documentSize.height ? `${documentSize.height}px` : "16rem"
          }}
        >
          <Document
            file={pdfUrl}
            onLoadSuccess={handleDocumentLoadSuccess}
            loading={
              <div className="flex h-48 items-center justify-center text-sm text-slate-600">
                Đang tải hợp đồng...
              </div>
            }
            error={
              <div className="flex h-48 flex-col items-center justify-center gap-3 text-sm text-rose-700">
                <p>Không thể hiển thị file PDF.</p>
                <p>Vui lòng kiểm tra lại liên kết hoặc thử tải lại trang.</p>
              </div>
            }
          >
            <div
              className="mx-auto flex w-full flex-col"
              style={{ gap: `${PAGE_GAP_PX}px`, width: documentSize.width ? `${documentSize.width}px` : "100%" }}
            >
              {trangDuocSinh.map((pageNumber) => (
                <div
                  key={pageNumber}
                  className="relative w-full select-none overflow-hidden rounded-md bg-white shadow"
                >
                  <Page
                    pageNumber={pageNumber}
                    width={pageWidth}
                    renderAnnotationLayer={false}
                    renderTextLayer={false}
                    onLoadSuccess={handlePageLoadSuccess(pageNumber)}
                  />
                </div>
              ))}
            </div>
          </Document>

          {signatureDataUrl && (
            <img
              data-chu-ky="true"
              src={signatureDataUrl ?? undefined}
              alt="Chữ ký"
              onLoad={({ currentTarget }) => {
                signatureAspectRatioRef.current = currentTarget.naturalWidth / (currentTarget.naturalHeight || 1)
                setIsSignatureLoaded(true)
              }}
              onPointerDown={handleSignaturePointerDown}
              onPointerMove={handleSignaturePointerMove}
              onPointerUp={handleSignaturePointerUp}
              onPointerCancel={handleSignaturePointerCancel}
              draggable={false}
              className="absolute cursor-grab select-none shadow-lg transition-transform duration-75 hover:scale-[1.01]"
              style={{
                left: signaturePixelPosition?.left ?? 0,
                top: signaturePixelPosition?.top ?? 0,
                width: signaturePixelSize.width,
                height: signaturePixelSize.height,
                opacity: coTheHienChuKy ? 1 : 0,
                pointerEvents: coTheHienChuKy ? "auto" : "none",
                touchAction: "none"
              }}
            />
          )}

          {!signatureDataUrl && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="rounded-md bg-white/90 px-4 py-2 text-sm text-slate-600">
                Vui lòng tải chữ ký base64 để bắt đầu kéo thả.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
