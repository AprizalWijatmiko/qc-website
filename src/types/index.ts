export interface User {
  id: string
  email?: string
  phone?: string
  role: 'USER' | 'ADMIN'
}

export interface Product {
  id: string
  name: string
  code: string
  quantity: number
  imageUrl?: string
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface LoginData {
  identifier: string // email or phone
  password: string
}

export interface RegisterData {
  email?: string
  phone?: string
  password: string
  role?: 'USER' | 'ADMIN'
}
