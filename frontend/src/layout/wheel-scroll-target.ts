const NATIVE_WHEEL_CONTROLS =
  'select, textarea, input[type="number"], input[type="range"], [contenteditable]:not([contenteditable="false"])'

export type ScrollAxis = "scrollLeft" | "scrollTop"

function axisOverflow(style: CSSStyleDeclaration, axis: ScrollAxis) {
  return axis === "scrollLeft" ? style.overflowX : style.overflowY
}

export function findScrollTarget(
  event: WheelEvent,
  axis: ScrollAxis,
  direction: number
) {
  const horizontal = axis === "scrollLeft"

  //  The event path includes portalled dialogs and panels attached to the body.
  for (const element of event.composedPath()) {
    if (!(element instanceof HTMLElement)) continue
    if (element.matches(NATIVE_WHEEL_CONTROLS)) return

    const style = getComputedStyle(element)
    const isPage = element === document.scrollingElement
    let overflow = axisOverflow(style, axis)
    if (isPage && overflow === "visible") {
      overflow = axisOverflow(getComputedStyle(document.body), axis)
    }
    if (
      isPage &&
      (element.hasAttribute("data-base-ui-scroll-locked") ||
        overflow === "hidden" ||
        overflow === "clip")
    )
      return

    const scrollable = overflow === "auto" || overflow === "scroll"
    if (isPage || scrollable) {
      const size = horizontal ? element.clientWidth : element.clientHeight
      const contentSize = horizontal
        ? element.scrollWidth
        : element.scrollHeight
      const range = Math.max(0, contentSize - size)
      const rtl = horizontal && style.direction === "rtl"
      const min = rtl ? -range : 0
      const max = rtl ? 0 : range
      const offset = element[axis]
      if (
        range > 0 &&
        (direction < 0 ? offset > min + 0.5 : offset < max - 0.5)
      ) {
        if (
          style.scrollSnapType !== "none" ||
          style.flexDirection.endsWith("-reverse")
        )
          return
        return { element, size, min, max, style }
      }
    }

    const overscroll = horizontal
      ? style.overscrollBehaviorX
      : style.overscrollBehaviorY
    if (
      (scrollable || overflow === "hidden") &&
      (overscroll === "contain" || overscroll === "none")
    )
      return
    if (element.matches('dialog[open], [aria-modal="true"]')) return
  }
}
