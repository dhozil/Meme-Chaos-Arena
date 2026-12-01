import fs from 'node:fs'
import { createAccount, createClient } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'

const walletDir = 'D:/Genlayer-project/wallet'
const deployment = JSON.parse(fs.readFileSync(new URL('../../deployment/deployment.json', import.meta.url), 'utf8'))
const envText = fs.readFileSync(walletDir + '/.env', 'utf8')
const keyLine = envText.split(/\r?\n/).find((line) => line.startsWith('GENLAYER_DEV_KEY='))
if (!keyLine) throw new Error('GENLAYER_DEV_KEY missing from wallet .env')
const key = keyLine.slice('GENLAYER_DEV_KEY='.length).trim().replace(/^["']|["']$/g, '')
if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error('GENLAYER_DEV_KEY is not a 32-byte hex key')

const account = createAccount(key)
const client = createClient({
  chain: studionet,
  endpoint: 'https://studio.genlayer.com/api',
  account,
})

const address = deployment.contract
const before = await client.readContract({ address, functionName: 'get_meme', args: ['m2'] })
console.log('before', before)

const estimate = await client.estimateTransactionFeesForWrite({
  address,
  functionName: 'tip_meme',
  args: ['m2', 1],
})
console.log('estimate_fee', estimate.feeValue.toString())
console.log('estimate_distribution', JSON.stringify(estimate.distribution, (_, value) => (typeof value === 'bigint' ? value.toString() : value)))

const hash = await client.writeContract({
  address,
  functionName: 'tip_meme',
  args: ['m2', 1],
  fees: {
    distribution: estimate.distribution,
    feeValue: estimate.feeValue,
  },
})
console.log('tx', hash)

const receipt = await client.waitForTransactionReceipt({
  hash,
  waitUntil: 'finalized',
  interval: 5000,
  retries: 240,
})
console.log('receipt_status', receipt.status_name ?? receipt.status)

const after = await client.readContract({ address, functionName: 'get_meme', args: ['m2'] })
console.log('after', after)
