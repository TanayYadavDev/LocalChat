const IDENTITY_STORAGE_KEY = 'localchat:identity'

export interface DeviceIdentity {
  deviceId: string
  publicKeyJwk: JsonWebKey
  privateKeyJwk: JsonWebKey
  createdAt: number
}

async function buildDeviceId(publicKeyJwk: JsonWebKey) {
  const encoded = new TextEncoder().encode(JSON.stringify(publicKeyJwk))
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  const bytes = Array.from(new Uint8Array(digest))
  const shortHash = bytes
    .slice(0, 8)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  return `device_${shortHash}`
}

async function generateIdentity() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDSA',
      namedCurve: 'P-256',
    },
    true,
    ['sign', 'verify'],
  )

  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey)
  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey)

  return {
    deviceId: await buildDeviceId(publicKeyJwk),
    publicKeyJwk,
    privateKeyJwk,
    createdAt: Date.now(),
  } satisfies DeviceIdentity
}

export async function getOrCreateDeviceIdentity() {
  const existingIdentity = localStorage.getItem(IDENTITY_STORAGE_KEY)

  if (existingIdentity) {
    return JSON.parse(existingIdentity) as DeviceIdentity
  }

  const identity = await generateIdentity()
  localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity))

  return identity
}
