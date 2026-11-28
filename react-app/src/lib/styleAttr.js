// Sets an element's style attribute to the exact text from the source page.
//
// React only accepts style objects, which it applies through the CSSOM. That rewrites the attribute
// (colors become rgb(), shorthands such as `border: none` can be expanded or dropped) and it drops any
// value with `!important`. Setting the original text keeps the markup byte-identical to the static page.
// The ref runs inside the same synchronous commit as the first render (see mountPage.jsx), so no frame
// is painted without the style.
export const styleAttr = (cssText) => (el) => {
  if (el) el.setAttribute('style', cssText);
};
