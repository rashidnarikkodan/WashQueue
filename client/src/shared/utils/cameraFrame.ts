export type CameraRotation = 0 | 90 | 180 | 270

/**
 * Draws a video or image frame onto an off-screen canvas, applying the specified
 * clockwise rotation without horizontal mirroring so captured output preserves
 * the true orientation.
 */
export function drawRotatedFrame(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  rotation: CameraRotation = 0,
  maxDimension?: number
): HTMLCanvasElement | null {
  const isQuarterTurn = rotation === 90 || rotation === 270
  let targetW = isQuarterTurn ? srcHeight : srcWidth
  let targetH = isQuarterTurn ? srcWidth : srcHeight

  if (maxDimension && (targetW > maxDimension || targetH > maxDimension)) {
    if (targetW > targetH) {
      targetH = Math.round((targetH * maxDimension) / targetW)
      targetW = maxDimension
    } else {
      targetW = Math.round((targetW * maxDimension) / targetH)
      targetH = maxDimension
    }
  }

  const canvas = document.createElement("canvas")
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  ctx.save()
  ctx.translate(targetW / 2, targetH / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  const drawW = isQuarterTurn ? targetH : targetW
  const drawH = isQuarterTurn ? targetW : targetH
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  return canvas
}
