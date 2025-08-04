import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword)
}

export function generateToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    console.log('verifyToken - token length:', token?.length);
    console.log('verifyToken - JWT_SECRET exists:', !!process.env.JWT_SECRET);
    const result = jwt.verify(token, process.env.JWT_SECRET!) as Record<string, unknown>
    console.log('verifyToken - success:', !!result);
    return result
  } catch (error) {
    console.log('verifyToken - error:', error instanceof Error ? error.message : 'Unknown error');
    return null
  }
}
