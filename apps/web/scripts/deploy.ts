import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const WEB = fileURLToPath(new URL('..', import.meta.url))
const BUILT = `${WEB}.cloudflare/output`
const PREVIOUS = `${WEB}.cloudflare/previous`
const HASHED = 'v1/workers/default/assets/assets'
const PROPAGATION_MS = 120_000

const deploy = async (label: string, output: string, extra: string | undefined) => {
  const cwd = `${WEB}.cloudflare/${label}`
  rmSync(cwd, { recursive: true, force: true })
  cpSync(output, `${cwd}/.cloudflare/output`, { recursive: true })
  if (extra) cpSync(`${extra}/${HASHED}`, `${cwd}/.cloudflare/output/${HASHED}`, { recursive: true, force: false })
  const args = process.argv.slice(2)
  const code = await Bun.spawn([`${WEB}node_modules/.bin/cf`, 'deploy', '--prebuilt', ...args], { cwd, stdio: ['inherit', 'inherit', 'inherit'] }).exited
  if (code !== 0) throw new Error(`${label} の deploy が失敗: ${code}`)
}

if (!existsSync(`${BUILT}/${HASHED}`)) throw new Error(`build の出力が無い: ${BUILT}/${HASHED}`)
const previous = process.env.CI && existsSync(`${PREVIOUS}/${HASHED}`) ? PREVIOUS : undefined
if (previous) {
  await deploy('stage-assets', previous, BUILT)
  await Bun.sleep(PROPAGATION_MS)
} else {
  console.log('前の版の build が無いので、1段で公開する')
}
await deploy('stage-pages', BUILT, previous)
rmSync(PREVIOUS, { recursive: true, force: true })
mkdirSync(PREVIOUS, { recursive: true })
cpSync(BUILT, PREVIOUS, { recursive: true })
