'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import SideNav from '../../components/SideNav';
import ProtectedRoute from '../../components/ProtectedRoute';
import { useAuth } from '../../context/AuthContext';

interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  description: string;
  image?: string;
  createdAt: string;
  isArchived: boolean;
}

export default function ProductDetail() {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();

  useEffect(() => {
    fetchProduct();
  }, [params.id]);

  const fetchProduct = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/products/${params.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setProduct(data);
      } else {
        alert('Product not found');
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Error fetching product:', error);
      alert('Error loading product');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Product not found</div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 flex">
        <SideNav currentUser={user} />
        
        <div className="flex-1 ml-64">
          <div className="bg-white shadow-sm border-b p-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => router.back()}
                  className="text-blue-500 hover:text-blue-600"
                >
                  ← Back
                </button>
                <h1 className="text-2xl font-bold text-gray-900">Product Details</h1>
              </div>
            </div>
          </div>

        <div className="p-6">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden max-w-4xl mx-auto">
            <div className="md:flex">
              <div className="md:w-1/2">
                {product.image ? (
                  <img
                    src={`/uploads/${product.image}`}
                    alt={product.name}
                    className="w-full h-96 object-cover"
                  />
                ) : (
                  <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-500">No Image</span>
                  </div>
                )}
              </div>

              <div className="md:w-1/2 p-8">
                <div className="space-y-6">
                  <div>
                    <h2 className="text-3xl font-bold text-gray-900">{product.name}</h2>
                    <p className="text-gray-600 mt-1">Code: {product.code}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-700">Category</h3>
                    <p className="text-gray-600">{product.category}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-700">Price</h3>
                    <p className="text-2xl font-bold text-green-600">${product.price.toFixed(2)}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-700">Quantity</h3>
                    <p className="text-gray-600">{product.quantity} units</p>
                  </div>

                  {product.description && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-700">Description</h3>
                      <p className="text-gray-600 leading-relaxed">{product.description}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-semibold text-gray-700">Created At</h3>
                    <p className="text-gray-600">
                      {new Date(product.createdAt).toLocaleDateString('id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  {product.isArchived && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                      <strong>Archived:</strong> This product has been archived.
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
