// Opens pages in headless Chrome like a visitor and saves the JSON the page itself loads.
// Node 22, no dependencies (built-in fetch and WebSocket).
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs'
const [, , outDir, ...pages] = process.argv
mkdirSync(outDir, { recursive: true })
const log = (s) => appendFileSync(`${outDir}/cdp-log.txt`, s + '\n')
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9333', '--user-data-dir=/tmp/cdp-prof', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets
for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://127.0.0.1:9333/json')).json(); break } catch { await sleep(500) } }
const page = targets.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pending = new Map(); const reqs = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Network.responseReceived') {
    const { requestId, response, type } = m.params
    if (type === 'XHR' || type === 'Fetch') reqs.set(requestId, { url: response.url, status: response.status, mime: response.mimeType })
  }
  if (m.method === 'Network.requestWillBeSent') {
    const { requestId, request, type } = m.params
    if (type === 'XHR' || type === 'Fetch') log(`REQ ${request.method} ${request.url} ${request.postData ? 'body=' + request.postData.slice(0, 200) : ''}`)
  }
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Network.enable', { maxTotalBufferSize: 100000000, maxResourceBufferSize: 50000000 })
await send('Page.enable')
let n = 0
for (const url of pages) {
  reqs.clear()
  log(`PAGE ${url}`)
  await send('Page.navigate', { url })
  await sleep(25000)
  for (const [rid, r] of reqs) {
    const b = await send('Network.getResponseBody', { requestId: rid })
    const body = b.result ? (b.result.base64Encoded ? Buffer.from(b.result.body, 'base64').toString('utf8') : b.result.body) : ''
    const name = `resp-${String(++n).padStart(3, '0')}.txt`
    writeFileSync(`${outDir}/${name}`, body)
    log(`RESP ${name} ${r.status} ${r.mime} ${body.length} ${r.url}`)
  }
  const dom = await send('Runtime.evaluate', { expression: 'document.body.innerText', returnByValue: true })
  writeFileSync(`${outDir}/text-${n}-${url.replace(/[^a-z0-9]+/gi, '_').slice(-40)}.txt`, dom.result?.result?.value ?? '')
}
ws.close(); chrome.kill()
