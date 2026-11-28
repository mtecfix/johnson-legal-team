// Rules shared by the converter and the parity check, so both treat the DOM the same way.

// HTML attribute -> React prop. Anything not listed here (and not aria-*/data-*) stops the converter,
// so a new attribute is reviewed instead of being silently renamed or dropped.
const RENAMED = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan',
  maxlength: 'maxLength', minlength: 'minLength', readonly: 'readOnly', autocomplete: 'autoComplete',
  novalidate: 'noValidate', srcset: 'srcSet', crossorigin: 'crossOrigin', referrerpolicy: 'referrerPolicy',
  enctype: 'encType', inputmode: 'inputMode', datetime: 'dateTime', contenteditable: 'contentEditable',
  'accept-charset': 'acceptCharset', frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', autofocus: 'autoFocus',
};
const AS_IS = new Set([
  'id', 'href', 'src', 'alt', 'title', 'target', 'rel', 'type', 'name', 'placeholder', 'rows', 'cols',
  'width', 'height', 'role', 'lang', 'dir', 'method', 'action', 'min', 'max', 'step', 'pattern',
  'loading', 'sizes', 'download', 'accept', 'spellcheck', 'draggable', 'scope', 'headers',
]);
const BOOLEAN = new Set(['required', 'disabled', 'hidden', 'autofocus', 'multiple', 'novalidate', 'readonly', 'allowfullscreen']);
// Attributes that would make React manage form state; mapped to their uncontrolled equivalents.
const FORM_STATE = { value: 'defaultValue', checked: 'defaultChecked' };

export function attrToProp(tag, name, where) {
  if (name.startsWith('aria-') || name.startsWith('data-')) return { name };
  if (name.startsWith('on')) throw new Error(`${where}: inline event handler ${name} on <${tag}>; port it by hand`);
  if (name === 'selected') throw new Error(`${where}: <option selected>; port it by hand`);
  if (FORM_STATE[name] && ['input', 'select', 'textarea'].includes(tag)) {
    return name === 'checked' ? { name: FORM_STATE[name], boolean: true } : { name: FORM_STATE[name] };
  }
  const prop = RENAMED[name] || (AS_IS.has(name) || BOOLEAN.has(name) ? name : null);
  if (!prop) throw new Error(`${where}: attribute "${name}" on <${tag}> is not mapped in dom-rules.mjs`);
  return { name: prop, boolean: BOOLEAN.has(name) };
}

// Whitespace-only text directly inside these elements is never rendered, and React warns about it.
const NO_WHITESPACE_TEXT = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup', 'select', 'optgroup']);
export const isDroppedWhitespace = (parentTag) => NO_WHITESPACE_TEXT.has(parentTag);
