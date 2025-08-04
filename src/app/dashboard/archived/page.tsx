'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import SideNav from '../../components/SideNav'
import ProtectedRoute from '../../components/ProtectedRoute'
import { useAuth } from '../../context/AuthContext'

interface Product {
  id: string
  code: string
  name: string
  category: string
  quantity: number
  reservedQty: number
  description: string
  imageUrl?: string
  createdAt: string
  isArchived: boolean
  user: {
    id: string
    email?: string
    phone?: string
    role: string
  }
}

export default function ArchivedProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { user, logout, loading: authLoading } = useAuth()
  const router = useRouter()

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch('/api/products?archived=true')
      if (response.ok) {
        const data = await response.json()
        const archivedProducts = data.filter((product: Product) => product.isArchived)
        setProducts(archivedProducts)
      } else {
        console.error('Failed to fetch products')
      }
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role !== 'ADMIN') {
        router.push('/dashboard')
        return
      }
      fetchProducts()
    }
  }, [user, authLoading, fetchProducts, router])

  const handleRestore = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin restore produk ini?')) {
      return
    }

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isArchived: false
        }),
      })

      if (response.ok) {
        fetchProducts()
      } else {
        const data = await response.json()
        alert(data.error || 'Restore failed')
      }
    } catch {
      alert('Network error. Please try again.')
    }
  }

  const handlePermanentDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus permanen produk ini? Tindakan ini tidak dapat dibatalkan!')) {
      return
    }

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchProducts()
        alert('Product permanently deleted successfully')
      } else {
        const data = await response.json()
        alert(data.error || 'Delete failed')
      }
    } catch {
      alert('Network error. Please try again.')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent border-t-blue-600 border-r-indigo-600 mx-auto mb-6"></div>
          <h3 className="text-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            Loading Archive
          </h3>
          <p className="text-gray-600">Please wait while we fetch your archived products...</p>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 flex">
        <SideNav currentUser={user} />
      
        <div className="flex-1">
          <nav className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-blue-100">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-20">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Archived Products
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Manage and restore your archived inventory
                  </p>
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={logout}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </nav>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Stats Overview */}
            <div className="mb-8">
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-blue-100 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Archive Summary</h3>
                    <p className="text-gray-600">Overview of your archived inventory</p>
                  </div>
                  <div className="bg-gradient-to-r from-orange-400 to-red-500 text-white px-4 py-2 rounded-xl font-semibold">
                    {products.length} Archived Items
                  </div>
                </div>
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {products.map((product) => (
                <div key={product.id} className="group bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-red-100 overflow-hidden hover:shadow-2xl transform hover:scale-[1.02] transition-all duration-300">
                  {product.imageUrl && product.imageUrl.trim() !== '' ? (
                    <div className="relative h-56 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                      <Image
                        src={product.imageUrl.startsWith('/') ? product.imageUrl : `/uploads/${product.imageUrl}`}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-500 opacity-70"
                        unoptimized
                      />
                      <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                        ARCHIVED
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-56 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                      <div className="text-center">
                        <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500 font-medium">No Image Available</p>
                      </div>
                      <div className="absolute top-3 right-3 bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                        ARCHIVED
                      </div>
                    </div>
                  )}
                  
                  <div className="p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-200">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span className="bg-gray-100 px-3 py-1 rounded-full font-medium">
                          Code: {product.code}
                        </span>
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">
                          Qty: {product.quantity}
                        </span>
                      </div>
                    </div>
                    
                    {product.description && (
                      <p className="text-gray-600 mb-4 text-sm bg-gray-50 rounded-xl p-4">
                        {product.description}
                      </p>
                    )}
                    
                    <p className="text-xs text-gray-400 mb-4">
                      Created by: {product.user.email || product.user.phone}
                    </p>
                    
                    <div className="flex gap-2 justify-between items-center">
                      <button
                        onClick={() => router.push(`/products/${product.id}`)}
                        className="bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg hover:shadow-xl transition-all duration-200"
                      >
                        Detail
                      </button>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRestore(product.id)}
                          className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-1"
                        >
                          🔄 Restore
                        </button>
                        <button
                          onClick={() => handlePermanentDelete(product.id)}
                          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-1"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {products.length === 0 && (
              <div className="text-center py-20">
                <div className="w-32 h-32 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg">
                  <span className="text-gray-400 text-6xl">🗂️</span>
                </div>
                <h3 className="text-3xl font-bold bg-gradient-to-r from-gray-600 to-gray-800 bg-clip-text text-transparent mb-4">
                  No Archived Products
                </h3>
                <p className="text-gray-600 text-lg max-w-md mx-auto">
                  All products are currently active. Archived products will appear here when you archive them.
                </p>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="mt-8 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-8 py-4 rounded-2xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  Back to Dashboard
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
