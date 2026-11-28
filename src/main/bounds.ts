interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** True if enough of the title bar lies on one of the screens to grab the window. */
export function visibleOn(window: Box, screens: Box[]): boolean {
  return screens.some((screen) => {
    const overlap =
      Math.min(window.x + window.width, screen.x + screen.width) - Math.max(window.x, screen.x)
    return overlap >= 100 && window.y >= screen.y - 10 && window.y < screen.y + screen.height - 40
  })
}
