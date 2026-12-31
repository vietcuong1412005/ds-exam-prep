// Dùng chung cho web và scripts/validate-data.mjs nên viết bằng JS thuần.

/** Bỏ dấu, chữ thường, tách số khỏi đơn vị, dùng dấu phẩy thập phân. @param {string} text */
export function normalize(text) {
  return ` ${text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/(\d)\.000(?!\d)/g, '$1000')
    .replace(/(\d)\.(?=\d)/g, '$1,')
    .replace(/(\d)(?=[a-z])/g, '$1 ')
    .replace(/,(?!\d)/g, ' ')
    .replace(/(^|[^\d]),/g, '$1 ')
    .replace(/[^a-z0-9,]+/g, ' ')
    .trim()} `;
}

/** @param {string} answer đã normalize @param {string} phrase */
function hasPhrase(answer, phrase) {
  const p = normalize(phrase).trim();
  // "146" khớp "146,77"; "0,83" khớp "0,837"
  const tail = /,\d+$/.test(p) ? '\\d*' : /(^| )\d+$/.test(p) ? '(,\\d+)?' : '';
  return new RegExp(` ${p}${tail} `).test(answer);
}

/** Câu trả lời có nhắc tới ý này không. @param {string} answer @param {string[]} keys */
export function mentions(answer, keys) {
  const a = normalize(answer);
  return keys.some((key) => key.split('&').every((phrase) => hasPhrase(a, phrase)));
}
