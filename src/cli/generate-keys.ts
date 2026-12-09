#!/usr/bin/env node
import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { exportPKCS8, exportSPKI, generateKeyPair } from 'jose'

try {
  const publicPath = new URL('../../config/public-key.pem', import.meta.url)
  const envPath = new URL('../../.env', import.meta.url)
  const publicKey = await readFile(publicPath, 'utf8')
  const env = await readFile(envPath, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') {
      throw error
    }
    return ''
  })
  if (publicKey.trim() || process.env.JWT_PRIVATE_KEY || /^\s*(?:export\s+)?JWT_PRIVATE_KEY\s*=/m.test(env)) {
    throw new Error('Keys already exist. Remove them explicitly before generating a replacement pair.')
  }

  const pair = await generateKeyPair('ES256', { extractable: true })
  const privatePem = await exportPKCS8(pair.privateKey)
  const publicPem = await exportSPKI(pair.publicKey)

  // Keep the private key in the ignored local configuration, never in the browser bundle.
  await appendFile(envPath, `\nJWT_PRIVATE_KEY=${JSON.stringify(privatePem)}\n`, { mode: 0o600 })
  await writeFile(publicPath, `${publicPem}\n`)
  console.log('Private key added to .env; public key written to config/public-key.pem.')
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not generate keys.')
  process.exitCode = 1
}
