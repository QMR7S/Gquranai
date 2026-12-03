// يوجّه الاستيراد من 'sdk' و'sdk/db' إلى البدائل المحلية أثناء الاختبار.
const STUB_BASE = new URL("./stub/", import.meta.url);

export async function resolve(specifier, context, next) {
  if (specifier === "sdk") {
    return { url: new URL("sdk.js", STUB_BASE).href, shortCircuit: true };
  }
  if (specifier === "sdk/db") {
    return { url: new URL("sdk-db.js", STUB_BASE).href, shortCircuit: true };
  }
  if (specifier === "sdk/api") {
    return { url: new URL("sdk.js", STUB_BASE).href, shortCircuit: true };
  }
  if (specifier === "sdk/fetch") {
    return { url: new URL("sdk.js", STUB_BASE).href, shortCircuit: true };
  }
  return next(specifier, context);
}
