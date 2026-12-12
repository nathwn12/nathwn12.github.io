type JsdomWindow = {
  _localStorage?: Storage;
  localStorage?: Storage;
};

const jsdomWindow = globalThis as unknown as JsdomWindow;
const jsdomStorage = jsdomWindow._localStorage;

if (
  jsdomStorage !== undefined &&
  typeof jsdomWindow.localStorage === "undefined"
) {
  Object.defineProperty(jsdomWindow, "localStorage", {
    configurable: true,
    enumerable: true,
    get: () => jsdomStorage,
  });
}
