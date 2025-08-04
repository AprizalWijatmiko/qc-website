'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from './context/AuthContext'

export default function Home() {
  const router = useRouter()
  const { user, loading } = useAuth()

  useEffect(() => {
    // Only check auth on client side
    if (!loading && user) {
      if (user.role === 'ADMIN') {
        router.push('/dashboard')
      } else {
        router.push('/user')
      }
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Quality Control System
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Sistem manajemen produk untuk quality control
          </p>
        </div>
        
        <div className="space-y-4">
          <Link
            href="/login"
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Masuk ke Sistem
          </Link>
          
          <Link
            href="/register"
            className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Daftar Akun Baru
          </Link>
        </div>
        
        <div className="mt-8 text-sm text-gray-500">
          <p>Fitur sistem:</p>
          <ul className="mt-2 space-y-1">
            <li>✓ Login dengan email atau nomor HP</li>
            <li>✓ Manajemen produk (CRUD)</li>
            <li>✓ Upload gambar produk</li>
            <li>✓ Role-based access (User/Admin)</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
