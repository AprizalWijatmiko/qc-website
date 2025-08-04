'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '../context/AuthContext';

interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number;
  reservedQty: number;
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

export default function UserDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestingProductId, setRequestingProductId] = useState<string | null>(null);
  const [requestQuantity, setRequestQuantity] = useState<number>(0);
  const [requestNotes, setRequestNotes] = useState<string>('');
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role === 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    fetchProducts();
  }, [user, router]);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      if (response.ok) {
        const data = await response.json();
        // Filter hanya produk yang tidak diarchive dan masih ada stock
        // API mengembalikan array langsung, bukan object dengan property products
        const availableProducts = data.filter((product: Product) => 
          !product.isArchived && (product.quantity - product.reservedQty) > 0
        );
        setProducts(availableProducts);
      } else {
        setError('Failed to load products');
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestProduct = async (productId: string) => {
    if (!requestQuantity || requestQuantity <= 0) {
      alert('Please enter a valid quantity');
      return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) return;

    const availableQty = product.quantity - product.reservedQty;
    if (requestQuantity > availableQty) {
      alert(`Not enough stock. Available: ${availableQty}`);
      return;
    }

    try {
      const response = await fetch('/api/product-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId,
          quantity: requestQuantity,
          notes: requestNotes.trim() || undefined,
        }),
      });

      if (response.ok) {
        alert('Product request submitted successfully!');
        setRequestingProductId(null);
        setRequestQuantity(0);
        setRequestNotes('');
        fetchProducts(); // Refresh to show updated reserved quantity
      } else {
        const data = await response.json();
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error submitting request:', error);
      alert('Error submitting request');
    }
  };

  const openRequestModal = (productId: string) => {
    setRequestingProductId(productId);
    setRequestQuantity(0);
    setRequestNotes('');
  };

  const closeRequestModal = () => {
    setRequestingProductId(null);
    setRequestQuantity(0);
    setRequestNotes('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-red-600">{error}</div>
      </div>
    );
  }

  const requestingProduct = products.find(p => p.id === requestingProductId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Enhanced Header */}
      <div className="bg-white shadow-xl border-b border-gray-200 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Product Catalog
              </h1>
              <p className="text-gray-600 mt-2 text-lg">Browse and request products from our inventory</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/user/requests')}
                className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-full hover:from-green-600 hover:to-green-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
              >
                <span className="text-lg">📋</span>
                My Requests
              </button>
              <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-full">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {(user?.email || user?.phone || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-gray-700 font-medium">Welcome, {user?.email || user?.phone}</span>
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
      <div className="max-w-7xl mx-auto p-8">
        {products.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-8">
              <span className="text-gray-400 text-6xl">📦</span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">No Products Available</h2>
            <p className="text-gray-600 text-lg max-w-md mx-auto">
              There are currently no products available for request. Please check back later or contact an administrator.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {products.map((product) => {
              const availableQty = product.quantity - product.reservedQty;
              return (
                <div key={product.id} className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2">
                  {/* Enhanced Product Image */}
                  <div className="relative h-64 bg-gradient-to-br from-gray-100 to-gray-200">
                    {product.imageUrl && product.imageUrl.trim() !== '' ? (
                      <Image
                        src={product.imageUrl.startsWith('/') ? product.imageUrl : `/uploads/${product.imageUrl}`}
                        alt={product.name}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-center">
                          <div className="w-20 h-20 bg-gray-300 rounded-full flex items-center justify-center mx-auto mb-3">
                            <span className="text-gray-500 text-3xl">📦</span>
                          </div>
                          <p className="text-gray-500 font-medium">No Image Available</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Enhanced Stock Status Badge */}
                    <div className="absolute top-4 right-4">
                      {availableQty > 10 ? (
                        <span className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg backdrop-blur-sm">
                          ✅ Available
                        </span>
                      ) : availableQty > 0 ? (
                        <span className="bg-yellow-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg backdrop-blur-sm">
                          ⚠️ Limited
                        </span>
                      ) : (
                        <span className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg backdrop-blur-sm">
                          ❌ Unavailable
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Enhanced Product Info */}
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-xl font-bold text-gray-900 line-clamp-1">{product.name}</h3>
                      <span className="text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                        {product.code}
                      </span>
                    </div>
                    
                    <p className="text-blue-600 font-semibold mb-4 bg-blue-50 px-4 py-2 rounded-xl inline-block">
                      📂 {product.category}
                    </p>
                    
                    {product.description && (
                      <p className="text-gray-600 mb-4 line-clamp-2 bg-gray-50 p-4 rounded-xl">
                        💭 {product.description}
                      </p>
                    )}

                    {/* Enhanced Stock Information */}
                    <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl p-5 mb-6">
                      <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <span className="text-lg">📊</span>
                        Stock Information
                      </h4>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Available Units</span>
                          <span className={`font-bold text-xl ${availableQty > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {availableQty}
                          </span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Total Stock</span>
                          <span className="text-gray-900 font-semibold">{product.quantity}</span>
                        </div>
                        
                        {product.reservedQty > 0 && (
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600 font-medium">Reserved</span>
                            <span className="text-yellow-600 font-semibold">{product.reservedQty}</span>
                          </div>
                        )}
                        
                        {/* Stock Progress Bar */}
                        <div className="mt-4">
                          <div className="w-full bg-gray-200 rounded-full h-3">
                            <div 
                              className={`h-3 rounded-full transition-all duration-500 ${
                                availableQty > 10 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                                availableQty > 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' : 
                                'bg-gradient-to-r from-red-400 to-red-600'
                              }`}
                              style={{
                                width: `${Math.max(5, (availableQty / product.quantity) * 100)}%`
                              }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 text-center">
                            {Math.round((availableQty / product.quantity) * 100)}% available
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Enhanced Request Button */}
                    <button
                      onClick={() => openRequestModal(product.id)}
                      disabled={availableQty <= 0}
                      className={`w-full py-4 px-6 rounded-2xl font-bold text-lg transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-3 ${
                        availableQty > 0
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 transform hover:scale-105'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {availableQty > 0 ? (
                        <>
                          <span className="text-2xl">📋</span>
                          Request Product
                        </>
                      ) : (
                        <>
                          <span className="text-2xl">❌</span>
                          Out of Stock
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Enhanced Request Modal */}
      {requestingProductId && requestingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md mx-4 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-8 py-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                  <span className="text-2xl">📋</span>
                  Request Product
                </h3>
                <button
                  onClick={closeRequestModal}
                  className="text-white hover:text-gray-200 transition-colors duration-200 p-2 hover:bg-white hover:bg-opacity-20 rounded-full"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-blue-100 mt-2">Fill in the details for your product request</p>
            </div>

            {/* Modal Content */}
            <div className="p-8">
              {/* Product Info */}
              <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                <h4 className="font-bold text-gray-900 text-xl mb-2">{requestingProduct.name}</h4>
                <p className="text-gray-600 mb-3">
                  <span className="font-medium">Product Code:</span> {requestingProduct.code}
                </p>
                <div className="flex items-center justify-between bg-white rounded-xl p-4">
                  <span className="text-gray-600 font-medium">Available Units</span>
                  <span className="font-bold text-2xl text-green-600">
                    {requestingProduct.quantity - requestingProduct.reservedQty}
                  </span>
                </div>
              </div>

              {/* Quantity Input */}
              <div className="mb-6">
                <label htmlFor="quantity" className="block text-sm font-bold text-gray-700 mb-3">
                  <span className="flex items-center gap-2">
                    <span className="text-lg">🔢</span>
                    Quantity Required *
                  </span>
                </label>
                <input
                  type="number"
                  id="quantity"
                  min="0"
                  max={requestingProduct.quantity - requestingProduct.reservedQty}
                  value={requestQuantity}
                  onChange={(e) => setRequestQuantity(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-4 border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-0 transition-colors duration-200 text-lg font-semibold text-center"
                  placeholder="Enter quantity"
                />
                <p className="text-gray-500 text-sm mt-2 text-center">
                  Maximum available: {requestingProduct.quantity - requestingProduct.reservedQty} units
                </p>
              </div>

              {/* Notes Input */}
              <div className="mb-8">
                <label htmlFor="notes" className="block text-sm font-bold text-gray-700 mb-3">
                  <span className="flex items-center gap-2">
                    <span className="text-lg">📝</span>
                    Additional Notes (optional)
                  </span>
                </label>
                <textarea
                  id="notes"
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-4 border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-0 transition-colors duration-200 resize-none"
                  placeholder="Add any special instructions or notes for your request..."
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <button
                  onClick={closeRequestModal}
                  className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-2xl hover:bg-gray-300 transition-colors duration-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleRequestProduct(requestingProductId)}
                  className="flex-1 px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl"
                >
                  Submit Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
