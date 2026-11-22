import { JSDOM } from "jsdom"

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost", pretendToBeVisual: true })
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "DocumentFragment",
  "MutationObserver", "Event", "MouseEvent", "KeyboardEvent", "HTMLButtonElement", "HTMLInputElement",
  "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"] ) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true,
    value: typeof dom.window[key] === "function" && ["getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"].includes(key)
      ? dom.window[key].bind(dom.window) : dom.window[key] })
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
