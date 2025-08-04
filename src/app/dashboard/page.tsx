'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import SideNav from '../components/SideNav';
import ProtectedRoute from '../components/ProtectedRoute';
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
}

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    quantity: '',
    description: '',
    image: null as File | null
  });
  
  // Camera states
  const [showCamera, setShowCamera] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [currentStream, setCurrentStream] = useState<MediaStream | null>(null);
  
  // Refs for camera
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const router = useRouter();
  const { user, logout, loading: authLoading } = useAuth();

  const fetchProducts = useCallback(async () => {
    try {
      console.log('Fetching products...');
      
      const response = await fetch('/api/products');
      
      console.log('fetchProducts response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('API response data:', data);
        console.log('Is array:', Array.isArray(data));
        console.log('Data length:', data?.length || 0);
        
        // Ensure data is an array before filtering
        if (Array.isArray(data)) {
          const filteredProducts = data.filter((product: Product) => !product.isArchived);
          console.log('Filtered products count:', filteredProducts.length);
          setProducts(filteredProducts);
        } else {
          console.error('API response is not an array:', data);
          setProducts([]);
        }
      } else {
        console.error('Failed to fetch products:', response.status);
        setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only fetch products if user is authenticated and not loading
    if (user && !authLoading) {
      fetchProducts();
    }
  }, [user, authLoading, fetchProducts]);

  // Camera functions
  const startCamera = async (facingMode: 'user' | 'environment') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCurrentStream(stream);
        setCameraActive(true);
        setCapturedImage(null);
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Unable to access camera. Please check your camera permissions.');
    }
  };

  const stopCamera = () => {
    if (currentStream) {
      currentStream.getTracks().forEach(track => track.stop());
      setCurrentStream(null);
    }
    setCameraActive(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageDataUrl);
      }
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
  };

  const useCapturedImage = () => {
    if (capturedImage) {
      // Convert data URL to File
      fetch(capturedImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'captured-image.jpg', { type: 'image/jpeg' });
          setFormData({ ...formData, image: file });
          setCapturedImage(null);
          stopCamera();
          setShowCamera(false);
        });
    }
  };

  // Cleanup camera on component unmount
  useEffect(() => {
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [currentStream]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('category', formData.category);
      formDataToSend.append('quantity', formData.quantity);
      formDataToSend.append('description', formData.description);
      
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }

      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        body: formDataToSend,
      });

      if (response.ok) {
        setShowForm(false);
        setEditingProduct(null);
        setFormData({
          name: '',
          category: '',
          quantity: '',
          description: '',
          image: null
        });
        fetchProducts();
      } else {
        alert('Error saving product');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Error saving product');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      quantity: product.quantity.toString(),
      description: product.description || '',
      image: null
    });
    setShowForm(true);
  };

  const handleArchive = async (id: string) => {
    if (!confirm('Are you sure you want to archive this product?')) return;
    
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isArchived: true }),
      });

      if (response.ok) {
        fetchProducts();
      } else {
        alert('Error archiving product');
      }
    } catch (error) {
      console.error('Error archiving product:', error);
      alert('Error archiving product');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <SideNav currentUser={user} />
        
        <div className="ml-64">
          {/* Enhanced Header */}
          <div className="bg-white shadow-lg border-b border-gray-200 backdrop-blur-sm">
            <div className="px-6 py-5">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    Quality Control Dashboard
                  </h1>
                  <p className="text-gray-600 mt-1">Manage your inventory and product requests</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-full">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium text-sm">
                        {user?.email?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-gray-700 font-medium">Welcome, {user?.email}</span>
                  </div>
                  <button
                    onClick={logout}
                    className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-2 rounded-full hover:from-red-600 hover:to-red-700 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
                  >
                    🚪 Logout
                  </button>
                </div>
              </div>
            </div>
          </div>

        {/* Enhanced Content */}
        <div className="p-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Total Products</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{products.length}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-xl">📦</span>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Low Stock Items</p>
                  <p className="text-3xl font-bold text-orange-600 mt-1">
                    {products.filter(p => (p.quantity - (p.reservedQty || 0)) <= 5).length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                  <span className="text-orange-600 text-xl">⚠️</span>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Total Reserved</p>
                  <p className="text-3xl font-bold text-purple-600 mt-1">
                    {products.reduce((sum, p) => sum + (p.reservedQty || 0), 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-purple-600 text-xl">🔒</span>
                </div>
              </div>
            </div>
          </div>

          {user?.role === 'ADMIN' && (
            <div className="mb-8 flex gap-4 items-center">
              <button
                onClick={() => {
                  setShowForm(!showForm);
                  setEditingProduct(null);
                  setFormData({
                    name: '',
                    category: '',
                    quantity: '',
                    description: '',
                    image: null
                  });
                }}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-4 rounded-2xl hover:from-blue-600 hover:to-blue-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3"
              >
                <span className="text-xl">➕</span>
                {showForm ? 'Cancel' : 'Add New Product'}
              </button>
              <button
                onClick={() => router.push('/dashboard/archived')}
                className="bg-gradient-to-r from-gray-500 to-gray-600 text-white px-8 py-4 rounded-2xl hover:from-gray-600 hover:to-gray-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3"
              >
                <span className="text-xl">�️</span>
                Archived Products
              </button>
              <button
                onClick={() => router.push('/dashboard/requests')}
                className="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-4 rounded-2xl hover:from-green-600 hover:to-green-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3"
              >
                <span className="text-xl">📋</span>
                View Requests
              </button>
            </div>
          )}

          {/* Enhanced Form */}
          {showForm && user?.role === 'ADMIN' && (
            <div className="bg-white rounded-2xl shadow-xl mb-8 overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-8 py-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                  <span className="text-2xl">{editingProduct ? '✏️' : '➕'}</span>
                  {editingProduct ? 'Edit Product Quantity' : 'Add New Product'}
                </h2>
                <p className="text-blue-100 mt-2">
                  {editingProduct ? 'Update the quantity for this product' : 'Fill in the details to add a new product to your inventory'}
                </p>
              </div>
              
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Product Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:ring-0 transition-colors duration-200"
                      placeholder="Enter product name"
                      required
                      disabled={editingProduct !== null}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:ring-0 transition-colors duration-200"
                      placeholder="Enter product category"
                      required
                      disabled={editingProduct !== null}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:ring-0 transition-colors duration-200"
                    placeholder="Enter quantity"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 h-32 focus:border-blue-500 focus:ring-0 transition-colors duration-200 resize-none"
                    placeholder="Enter product description"
                    disabled={editingProduct !== null}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Product Image</label>
                  <div className="space-y-4">
                    {/* Enhanced Upload Options */}
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setShowCamera(false)}
                        className={`px-6 py-3 rounded-xl border-2 font-medium transition-all duration-200 flex items-center gap-2 ${
                          !showCamera 
                            ? 'bg-blue-500 text-white border-blue-500 shadow-lg' 
                            : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <span className="text-lg">📁</span>
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCamera(true)}
                        className={`px-6 py-3 rounded-xl border-2 font-medium transition-all duration-200 flex items-center gap-2 ${
                          showCamera 
                            ? 'bg-blue-500 text-white border-blue-500 shadow-lg' 
                            : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <span className="text-lg">📷</span>
                        Use Camera
                      </button>
                    </div>

                    {/* Enhanced File Upload */}
                    {!showCamera && (
                      <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 hover:border-blue-400 transition-colors duration-200">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setFormData({...formData, image: e.target.files?.[0] || null})}
                          className="w-full text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          disabled={editingProduct !== null}
                        />
                        <p className="text-gray-500 text-sm mt-2">Drag and drop an image, or click to browse</p>
                      </div>
                    )}

                    {/* Enhanced Camera Capture */}
                    {showCamera && (
                      <div className="space-y-4">
                        <div className="flex gap-3 flex-wrap">
                          <button
                            type="button"
                            onClick={() => startCamera('user')}
                            className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                          >
                            <span className="text-lg">📱</span>
                            Front Camera
                          </button>
                          <button
                            type="button"
                            onClick={() => startCamera('environment')}
                            className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                          >
                            <span className="text-lg">📷</span>
                            Back Camera
                          </button>
                          {cameraActive && (
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2"
                            >
                              <span className="text-lg">❌</span>
                              Stop Camera
                            </button>
                          )}
                        </div>

                        {/* Enhanced Camera Video Stream */}
                        {cameraActive && (
                          <div className="relative bg-black rounded-2xl overflow-hidden shadow-2xl">
                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              className="w-full max-w-md h-80 bg-black rounded-2xl object-cover"
                            />
                            <button
                              type="button"
                              onClick={capturePhoto}
                              className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-full p-4 shadow-2xl hover:bg-gray-100 transition-colors duration-200"
                            >
                              <span className="text-2xl">📸</span>
                            </button>
                          </div>
                        )}

                        {/* Canvas for captured image (hidden) */}
                        <canvas
                          ref={canvasRef}
                          className="hidden"
                        />

                        {/* Enhanced Preview captured image */}
                        {capturedImage && (
                          <div className="space-y-4">
                            <p className="text-sm font-semibold text-gray-700">📸 Captured Image:</p>
                            <div className="relative rounded-2xl overflow-hidden shadow-lg">
                              <Image
                                src={capturedImage}
                                alt="Captured"
                                width={400}
                                height={256}
                                className="w-full max-w-md h-64 object-cover"
                                unoptimized
                              />
                            </div>
                            <div className="flex gap-3">
                              <button
                                type="button"
                                onClick={retakePhoto}
                                className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 text-white rounded-xl hover:from-yellow-600 hover:to-yellow-700 transition-all duration-200 font-medium flex items-center gap-2"
                              >
                                <span className="text-lg">🔄</span>
                                Retake
                              </button>
                              <button
                                type="button"
                                onClick={useCapturedImage}
                                className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 font-medium flex items-center gap-2"
                              >
                                <span className="text-lg">✅</span>
                                Use This Image
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Enhanced Selected image preview */}
                    {formData.image && (
                      <div className="space-y-4">
                        <p className="text-sm font-semibold text-gray-700">🖼️ Selected Image:</p>
                        <div className="relative rounded-2xl overflow-hidden shadow-lg">
                          <Image
                            src={typeof formData.image === 'string' ? formData.image : URL.createObjectURL(formData.image)}
                            alt="Selected"
                            width={400}
                            height={256}
                            className="w-full max-w-md h-64 object-cover"
                            unoptimized
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex justify-end pt-6">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-4 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl flex items-center gap-3"
                  >
                    <span className="text-xl">{editingProduct ? '💾' : '➕'}</span>
                    {editingProduct ? 'Update Product' : 'Add Product'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Enhanced Products Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {products.map((product) => (
              <div key={product.id} className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
                {/* Product Image */}
                <div className="relative h-56 bg-gradient-to-br from-gray-100 to-gray-200">
                  {product.imageUrl && product.imageUrl.trim() !== '' ? (
                    <Image
                      src={product.imageUrl.startsWith('/') ? product.imageUrl : `/uploads/${product.imageUrl}`}
                      alt={product.name}
                      width={400}
                      height={224}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center mx-auto mb-2">
                          <span className="text-gray-500 text-2xl">📦</span>
                        </div>
                        <p className="text-gray-500 text-sm">No Image</p>
                      </div>
                    </div>
                  )}
                  
                  {/* Stock Status Badge */}
                  <div className="absolute top-4 right-4">
                    {(product.quantity - (product.reservedQty || 0)) > 10 ? (
                      <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg">
                        ✅ In Stock
                      </span>
                    ) : (product.quantity - (product.reservedQty || 0)) > 0 ? (
                      <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg">
                        ⚠️ Low Stock
                      </span>
                    ) : (
                      <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg">
                        ❌ Out of Stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Product Content */}
                <div className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-bold text-gray-900 line-clamp-1">{product.name}</h3>
                    <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-lg">
                      {product.code}
                    </span>
                  </div>
                  
                  <p className="text-blue-600 font-medium mb-3 bg-blue-50 px-3 py-1 rounded-lg inline-block">
                    📂 {product.category}
                  </p>
                  
                  {/* Enhanced Stock Info */}
                  <div className="space-y-3 mb-4">
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600 text-sm font-medium">Total Quantity</span>
                        <span className="font-bold text-gray-900 text-lg">{product.quantity}</span>
                      </div>
                      
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600 text-sm font-medium">Reserved</span>
                        <span className="font-semibold text-yellow-600">{product.reservedQty || 0}</span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 text-sm font-medium">Available</span>
                        <span className={`font-bold text-lg ${(product.quantity - (product.reservedQty || 0)) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {product.quantity - (product.reservedQty || 0)}
                        </span>
                      </div>
                      
                      {/* Stock Progress Bar */}
                      <div className="mt-3">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              (product.quantity - (product.reservedQty || 0)) > 10 ? 'bg-green-500' :
                              (product.quantity - (product.reservedQty || 0)) > 0 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{
                              width: `${Math.max(5, ((product.quantity - (product.reservedQty || 0)) / product.quantity) * 100)}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {product.description && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2 bg-gray-50 p-3 rounded-lg">
                      💭 {product.description}
                    </p>
                  )}
                  
                  {/* Enhanced Action Buttons */}
                  <div className="space-y-3">
                    <button
                      onClick={() => router.push(`/dashboard/products/${product.id}`)}
                      className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-3 rounded-xl text-sm hover:from-blue-600 hover:to-blue-700 font-medium transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                    >
                      <span className="text-lg">👁️</span>
                      View Details
                    </button>
                    
                    {user?.role === 'ADMIN' && (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => handleEdit(product)}
                          className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-3 py-3 rounded-xl text-sm hover:from-orange-600 hover:to-orange-700 font-medium transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-1"
                        >
                          <span className="text-sm">✏️</span>
                          Edit Qty
                        </button>
                        <button
                          onClick={() => handleArchive(product.id)}
                          className="bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-3 rounded-xl text-sm hover:from-red-600 hover:to-red-700 font-medium transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-1"
                        >
                          <span className="text-sm">🗄️</span>
                          Archive
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Enhanced Empty State */}
          {products.length === 0 && (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-gray-400 text-4xl">📦</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">No Products Found</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by adding your first product to the inventory. Click the &quot;Add New Product&quot; button above.
              </p>
              {user?.role === 'ADMIN' && (
                <button
                  onClick={() => {
                    setShowForm(true);
                    setEditingProduct(null);
                    setFormData({
                      name: '',
                      category: '',
                      quantity: '',
                      description: '',
                      image: null
                    });
                  }}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-xl hover:from-blue-600 hover:to-blue-700 font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2 mx-auto"
                >
                  <span className="text-xl">➕</span>
                  Add Your First Product
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
    </ProtectedRoute>
  );
}
