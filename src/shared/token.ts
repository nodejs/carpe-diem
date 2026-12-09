import { importSPKI, jwtVerify } from 'jose'

export const tokenAudience = 'carpe-diem'
export const tokenIssuer = 'carpe-diem-cli'

export async function verifyToken (token: string, publicKey: string) {
  const key = await importSPKI(publicKey, 'ES256')
  const { payload } = await jwtVerify(token, key, {
    algorithms: ['ES256'],
    audience: tokenAudience,
    issuer: tokenIssuer,
    requiredClaims: ['sub', 'iat', 'exp']
  })

  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Invalid token subject.')
  }

  return payload.sub
}
