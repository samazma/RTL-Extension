'use strict';
const fixtureBaseline = [document.body, ...document.body.querySelectorAll('*')].map(node => ({ node, attributes: [...node.attributes].map(attr => [attr.name, attr.value]) }));
document.getElementById('add').addEventListener('click', () => {
  const paragraph = document.createElement('p'); paragraph.textContent = 'فقرة ديناميكية English';
  const editor = document.createElement('div'); editor.contentEditable = 'true'; editor.textContent = 'Dynamic editor محرر جديد';
  document.getElementById('dynamic').append(paragraph, editor);
});
globalThis.fixtureAttributesUnchanged = () => fixtureBaseline.every(({ node, attributes }) =>
  JSON.stringify([...node.attributes].map(attr => [attr.name, attr.value])) === JSON.stringify(attributes));