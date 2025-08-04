'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import SideNav from '../../../components/SideNav';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../context/AuthContext';

interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number;
  description: string;
  imageUrl?: string;
  createdAt: string;
  isArchived: boolean;
  user: {
    id: string;
    email?: string;
    phone?: string;
    role: string;
  };
}

export default function ProductDetailPage() {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await fetch(`/api/products/${params.id}`);
        
        if (response.ok) {
          const data = await response.json();
          setProduct(data.product);
        } else if (response.status === 404) {
          setError('Product not found');
        } else {
          setError('Failed to load product');
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchProduct();
    }
  }, [params.id]);

  const handleArchive = async () => {
    if (!product || !confirm('Are you sure you want to archive this product?')) return;

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isArchived: true }),
      });

      if (response.ok) {
        alert('Product archived successfully');
        router.push('/dashboard');
      } else {
        alert('Error archiving product');
      }
    } catch (error) {
      console.error('Error archiving product:', error);
      alert('Error archiving product');
    }
  };

  const handleRestore = async () => {
    if (!product || !confirm('Are you sure you want to restore this product?')) return;

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isArchived: false }),
      });

      if (response.ok) {
        alert('Product restored successfully');
        router.push('/dashboard');
      } else {
        alert('Error restoring product');
      }
    } catch (error) {
      console.error('Error restoring product:', error);
      alert('Error restoring product');
    }
  };

  if (loading) {
    return (
      <ProtectedRoute requireAdmin={true}>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
          <SideNav currentUser={user} />
          <div className="ml-64">
            <div className="flex items-center justify-center h-screen">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <div className="text-xl font-semibold text-gray-700">Loading Product Details...</div>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !product) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50">
          <SideNav currentUser={user} />
          <div className="ml-64">
            {/* Enhanced Error Header */}
            <div className="bg-white shadow-xl border-b border-gray-200 backdrop-blur-sm">
              <div className="px-6 py-5">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                      Product Not Found
                    </h1>
                    <p className="text-gray-600 mt-1">The requested product could not be found</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => router.push('/dashboard')}
                      className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-full hover:from-blue-600 hover:to-blue-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                    >
                      <span className="text-lg">🏠</span>
                      Dashboard
                    </button>
                    <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-full">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium text-sm">
                          {user?.email?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-gray-700 font-medium">{user?.email}</span>
                    </div>
                    <button
                      onClick={logout}
                      className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-full hover:from-red-600 hover:to-red-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                    >
                      <span className="text-lg">🚪</span>
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8">
              <div className="max-w-2xl mx-auto text-center py-20">
                <div className="w-32 h-32 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-8">
                  <span className="text-red-500 text-6xl">❌</span>
                </div>
                <h2 className="text-4xl font-bold text-gray-900 mb-4">Product Not Found</h2>
                <p className="text-gray-600 text-lg mb-8">{error}</p>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-4 rounded-2xl hover:from-blue-600 hover:to-blue-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3 mx-auto"
                >
                  <span className="text-xl">🏠</span>
                  Return to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <SideNav currentUser={user} />
        
        <div className="ml-64">
          {/* Enhanced Header */}
          <div className="bg-white shadow-xl border-b border-gray-200 backdrop-blur-sm">
            <div className="px-6 py-5">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    Product Details
                  </h1>
                  <p className="text-gray-600 mt-1">View and manage product information</p>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => router.push('/dashboard')}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-full hover:from-blue-600 hover:to-blue-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                  >
                    <span className="text-lg">🏠</span>
                    Dashboard
                  </button>
                  <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-full">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium text-sm">
                        {user?.email?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-gray-700 font-medium">{user?.email}</span>
                  </div>
                  <button
                    onClick={logout}
                    className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-full hover:from-red-600 hover:to-red-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                  >
                    <span className="text-lg">🚪</span>
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Content */}
          <div className="p-8">
            <div className="max-w-6xl mx-auto">
              <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
                <div className="md:flex">
                  {/* Enhanced Image Section */}
                  <div className="md:w-1/2 relative">
                    {product.imageUrl && product.imageUrl.trim() !== '' ? (
                      <div className="relative w-full h-[500px]">
                        <Image
                          src={product.imageUrl.startsWith('/') ? product.imageUrl : `/uploads/${product.imageUrl}`}
                          alt={product.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                        {/* Image Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                      </div>
                    ) : (
                      <div className="w-full h-[500px] bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                        <div className="text-center">
                          <div className="w-24 h-24 bg-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="text-gray-500 text-4xl">📦</span>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-600 mb-2">No Image Available</h3>
                          <p className="text-gray-500">Product image not uploaded</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Status Badge on Image */}
                    <div className="absolute top-6 right-6">
                      {product.isArchived ? (
                        <span className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg backdrop-blur-sm">
                          🗄️ Archived
                        </span>
                      ) : (
                        <span className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg backdrop-blur-sm">
                          ✅ Active
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Enhanced Details Section */}
                  <div className="md:w-1/2 p-10">
                    <div className="flex justify-between items-start mb-8">
                      <div>
                        <h2 className="text-4xl font-bold text-gray-900 mb-2">{product.name}</h2>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 text-lg">Product Code:</span>
                          <span className="bg-gray-100 text-gray-800 px-4 py-2 rounded-full font-mono font-semibold">
                            {product.code}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div className="bg-blue-50 rounded-2xl p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <span className="text-2xl">📂</span>
                          Category
                        </h3>
                        <p className="text-blue-700 font-semibold text-lg bg-blue-100 px-4 py-2 rounded-xl inline-block">
                          {product.category}
                        </p>
                      </div>

                      <div className="bg-green-50 rounded-2xl p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <span className="text-2xl">📊</span>
                          Stock Information
                        </h3>
                        <div className="flex items-center justify-between bg-white rounded-xl p-4">
                          <span className="text-gray-600 font-medium">Available Quantity</span>
                          <span className="text-3xl font-bold text-green-600">{product.quantity}</span>
                        </div>
                        <p className="text-green-700 text-sm mt-2">Units in inventory</p>
                      </div>

                      {product.description && (
                        <div className="bg-purple-50 rounded-2xl p-6">
                          <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <span className="text-2xl">📝</span>
                            Description
                          </h3>
                          <p className="text-gray-700 leading-relaxed text-lg bg-white p-4 rounded-xl">
                            {product.description}
                          </p>
                        </div>
                      )}

                      <div className="bg-gray-50 rounded-2xl p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <span className="text-2xl">📅</span>
                          Product Information
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center bg-white rounded-xl p-4">
                            <span className="text-gray-600 font-medium">Created Date</span>
                            <span className="font-semibold text-gray-900">
                              {new Date(product.createdAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                          <div className="flex justify-between items-center bg-white rounded-xl p-4">
                            <span className="text-gray-600 font-medium">Created Time</span>
                            <span className="font-semibold text-gray-900">
                              {new Date(product.createdAt).toLocaleDateString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          <div className="flex justify-between items-center bg-white rounded-xl p-4">
                            <span className="text-gray-600 font-medium">Created By</span>
                            <span className="font-semibold text-gray-900">
                              {product.user.email || product.user.phone}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Enhanced Admin Actions */}
                    {user?.role === 'ADMIN' && (
                      <div className="mt-10 flex gap-4">
                        {product.isArchived ? (
                          <button
                            onClick={handleRestore}
                            className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-4 rounded-2xl hover:from-green-600 hover:to-green-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-3"
                          >
                            <span className="text-xl">🔄</span>
                            Restore Product
                          </button>
                        ) : (
                          <button
                            onClick={handleArchive}
                            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white px-8 py-4 rounded-2xl hover:from-red-600 hover:to-red-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-3"
                          >
                            <span className="text-xl">🗄️</span>
                            Archive Product
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
