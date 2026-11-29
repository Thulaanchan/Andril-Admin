import { readdir, readFile } from 'node:fs/promises';
async function files(dir) { return (await Promise.all((await readdir(dir, {withFileTypes:true})).map(e => e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))).flat(); }
const forbidden = /andril_mock_session|mock_session_token_|ephemeral_jwt_challenge_|MOCK SIMULATION|MOCK-MAP-|MOCK-REF-ADJ-/i;
for (const file of await files('dist/andril-admin/browser')) {
 if (!/\.(js|html|css)$/.test(file)) continue;
 const text = await readFile(file, 'utf8');
 if (forbidden.test(text) || /https?:\/\/(?:fonts\.googleapis|fonts\.gstatic)/i.test(text)) throw new Error(`Forbidden demo or external font content: ${file}`);
}
const source = await files('src');
for (const file of source.filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'))) {
 const text = await readFile(file, 'utf8');
 if (/sessionStorage|localStorage|provideHttpClient|HttpClient|fetch\(|WebSocket|XMLHttpRequest/.test(text)) throw new Error(`Unexpected identity storage or network client: ${file}`);
}
console.log('Foundation source graph and production marker checks passed. This is not backend security certification.');
