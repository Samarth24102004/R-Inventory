"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { SimulationProject } from '@/components/SimulationProjectView';
import AuthModal from '@/components/AuthModal';
import Interactive3DViewer from '@/components/Interactive3DViewer';
import { 
  Play, 
  Search, 
  Box, 
  ArrowRight, 
  Loader2, 
  Sparkles, 
  ChevronRight,
  Filter,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Download,
  ShoppingCart,
  ArrowUpDown,
  Cpu,
  Layers,
  X,
  Eye
} from 'lucide-react';
import Footer from '@/components/Footer';

export interface ThreeDModel {
  id: string;
  title: string;
  description: string;
  price: number;
  image_url: string;
  stl_file_path: string;
  created_at: string;
}

export interface UnifiedItem {
  id: string;
  itemType: 'simulation' | 'model';
  title: string;
  slug?: string;
  description: string;
  price: number;
  imageUrl?: string;
  category: string;
  author: string;
  stepsCount?: number;
  stlFilePath?: string;
  createdAt: string;
  isPurchased: boolean;
  raw: any;
}

function SimulationHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [simulations, setSimulations] = useState<SimulationProject[]>([]);
  const [models, setModels] = useState<ThreeDModel[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting State
  const initialType = searchParams.get('type') === 'model' ? 'model' : searchParams.get('type') === 'simulation' ? 'simulation' : 'all';
  const [typeFilter, setTypeFilter] = useState<'all' | 'simulation' | 'model'>(initialType);
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc' | 'oldest'>('newest');
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Authentication & Purchases State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [purchasedSimIds, setPurchasedSimIds] = useState<string[]>([]);
  const [purchasedModelIds, setPurchasedModelIds] = useState<string[]>([]);

  // Action / Loading States
  const [purchasingSimId, setPurchasingSimId] = useState<string | null>(null);
  const [purchasingModelId, setPurchasingModelId] = useState<string | null>(null);
  const [downloadingModelId, setDownloadingModelId] = useState<string | null>(null);

  // 3D Preview Modal State (Free for all users)
  const [active3DPreview, setActive3DPreview] = useState<{ model: ThreeDModel; viewUrl: string } | null>(null);
  const [loading3DPreviewId, setLoading3DPreviewId] = useState<string | null>(null);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [paymentConfirmation, setPaymentConfirmation] = useState<{
    item: UnifiedItem;
    paymentId: string;
  } | null>(null);

  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch simulations and 3d models in parallel
        const [simsRes, modelsRes, userRes] = await Promise.all([
          supabase.from('simulations').select('*').order('created_at', { ascending: false }),
          supabase.from('stl_models').select('*').order('created_at', { ascending: false }),
          supabase.auth.getUser()
        ]);

        if (simsRes.data) setSimulations(simsRes.data);
        if (modelsRes.data) setModels(modelsRes.data);

        const user = userRes.data?.user;
        setCurrentUser(user);

        // 2. Fetch user purchases
        if (user) {
          const { data: purchases } = await supabase
            .from('purchases')
            .select('simulation_id, model_id')
            .eq('user_id', user.id);

          if (purchases) {
            setPurchasedSimIds(purchases.map(p => p.simulation_id).filter(Boolean));
            setPurchasedModelIds(purchases.map(p => p.model_id).filter(Boolean));
          }
        }
      } catch (err) {
        console.error("Error loading simulation & 3D data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  // Update type filter if query param changes
  useEffect(() => {
    const qType = searchParams.get('type');
    if (qType === 'model') setTypeFilter('model');
    else if (qType === 'simulation') setTypeFilter('simulation');
  }, [searchParams]);

  // Combine both collections into UnifiedItems
  const unifiedItems: UnifiedItem[] = useMemo(() => {
    const simItems: UnifiedItem[] = simulations.map(s => ({
      id: s.id,
      itemType: 'simulation',
      title: s.title,
      slug: s.slug,
      description: s.description || 'Interactive simulation guide and 3D kinematics walkthrough.',
      price: Number(s.price || 0),
      imageUrl: s.hero_image || (s.steps?.find(st => st.images?.length > 0)?.images[0]) || '',
      category: s.category || '3D Design',
      author: s.author || 'Admin',
      stepsCount: s.steps?.length || 0,
      createdAt: s.created_at || new Date().toISOString(),
      isPurchased: purchasedSimIds.includes(s.id),
      raw: s
    }));

    const modelItems: UnifiedItem[] = models.map(m => ({
      id: m.id,
      itemType: 'model',
      title: m.title,
      description: m.description || 'Downloadable print-ready 3D STL CAD file.',
      price: Number(m.price || 0),
      imageUrl: m.image_url || '',
      category: '3D STL Model',
      author: 'Admin',
      stlFilePath: m.stl_file_path,
      createdAt: m.created_at || new Date().toISOString(),
      isPurchased: purchasedModelIds.includes(m.id),
      raw: m
    }));

    return [...simItems, ...modelItems];
  }, [simulations, models, purchasedSimIds, purchasedModelIds]);

  // Filtered and Sorted items
  const processedItems = useMemo(() => {
    let result = unifiedItems.filter(item => {
      // Type filter
      if (typeFilter === 'simulation' && item.itemType !== 'simulation') return false;
      if (typeFilter === 'model' && item.itemType !== 'model') return false;

      // Price filter
      if (priceFilter === 'free' && item.price > 0) return false;
      if (priceFilter === 'paid' && item.price <= 0) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesCat = item.category?.toLowerCase().includes(q);
        const matchesAuthor = item.author?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCat && !matchesAuthor) return false;
      }

      return true;
    });

    // Sort items
    result.sort((a, b) => {
      if (sortBy === 'price-asc') {
        return a.price - b.price;
      }
      if (sortBy === 'price-desc') {
        return b.price - a.price;
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      // 'newest' default
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  }, [unifiedItems, typeFilter, priceFilter, sortBy, searchQuery]);

  // Counts for tabs
  const simCount = unifiedItems.filter(i => i.itemType === 'simulation').length;
  const modelCount = unifiedItems.filter(i => i.itemType === 'model').length;

  // Actions: Open Free 3D Preview (Three.js WebGL)
  const handleOpen3DPreview = async (model: ThreeDModel) => {
    setLoading3DPreviewId(model.id);
    try {
      const res = await fetch(`/api/view-stl?modelId=${model.id}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setActive3DPreview({
        model,
        viewUrl: data.viewUrl
      });
    } catch (err: any) {
      alert(err.message || "Failed to load 3D preview");
    } finally {
      setLoading3DPreviewId(null);
    }
  };

  // Actions: Download STL
  const handleDownloadSTL = async (model: ThreeDModel) => {
    if (!currentUser) {
      setPendingAction(() => () => handleDownloadSTL(model));
      setAuthModalOpen(true);
      return;
    }

    setDownloadingModelId(model.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("No session token");

      const res = await fetch('/api/download-stl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ modelId: model.id })
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      // Download file
      const link = document.createElement('a');
      link.href = data.signedUrl;
      link.download = `${model.title.replace(/\s+/g, '_')}.stl`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setPurchasedModelIds(prev => prev.includes(model.id) ? prev : [...prev, model.id]);
    } catch (err: any) {
      alert(err.message || "Failed to download STL model");
    } finally {
      setDownloadingModelId(null);
    }
  };

  // Actions: Buy STL
  const handleBuySTL = async (model: ThreeDModel) => {
    if (!currentUser) {
      setPendingAction(() => () => handleBuySTL(model));
      setAuthModalOpen(true);
      return;
    }

    if (Number(model.price || 0) <= 0) {
      handleDownloadSTL(model);
      return;
    }

    setPurchasingModelId(model.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("No session token");

      const res = await fetch('/api/razorpay/create-order-stl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ modelId: model.id })
      });

      const orderData = await res.json();
      if (orderData.error) throw new Error(orderData.error);

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "RoS Inventory",
        description: `Lifetime access to ${model.title}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/razorpay/verify-stl', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                modelId: model.id
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setPurchasedModelIds(prev => [...prev, model.id]);
              const itemMatch = unifiedItems.find(i => i.id === model.id && i.itemType === 'model');
              if (itemMatch) {
                setPaymentConfirmation({
                  item: itemMatch,
                  paymentId: response.razorpay_payment_id
                });
              }
              // Automatically trigger download
              handleDownloadSTL(model);
            } else {
              alert(`Payment verification failed: ${verifyData.error}`);
            }
          } catch (vErr: any) {
            alert(`Verification error: ${vErr.message}`);
          }
        },
        prefill: { email: currentUser?.email },
        theme: { color: "#2563eb" }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert(err.message || "Failed to launch Razorpay checkout");
    } finally {
      setPurchasingModelId(null);
    }
  };

  // Actions: Unlock Simulation
  const handleUnlockSimulation = async (sim: SimulationProject) => {
    if (!currentUser) {
      setPendingAction(() => () => handleUnlockSimulation(sim));
      setAuthModalOpen(true);
      return;
    }

    const price = Number(sim.price || 0);
    if (price <= 0 || purchasedSimIds.includes(sim.id)) {
      router.push(`/simulation/${sim.slug}`);
      return;
    }

    setPurchasingSimId(sim.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("No session token");

      const res = await fetch('/api/razorpay/create-order-simulation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ simulationId: sim.id })
      });

      const orderData = await res.json();
      if (orderData.error) throw new Error(orderData.error);

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "RoS Inventory",
        description: `Lifetime access to ${sim.title}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/razorpay/verify-simulation', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                simulationId: sim.id
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setPurchasedSimIds(prev => [...prev, sim.id]);
              const itemMatch = unifiedItems.find(i => i.id === sim.id && i.itemType === 'simulation');
              if (itemMatch) {
                setPaymentConfirmation({
                  item: itemMatch,
                  paymentId: response.razorpay_payment_id
                });
              }
            } else {
              alert(`Payment verification failed: ${verifyData.error}`);
            }
          } catch (vErr: any) {
            alert(`Verification error: ${vErr.message}`);
          }
        },
        prefill: { email: currentUser?.email },
        theme: { color: "#2563eb" }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert(err.message || "Could not launch Razorpay gateway");
    } finally {
      setPurchasingSimId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading 3D models & simulations...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 selection:bg-blue-100 flex flex-col font-sans">
      
      {/* Top Banner & Header */}
      <div className="bg-white border-b border-gray-200 pt-28 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <Sparkles className="w-4 h-4" />
            <span>Interactive 3D WebGL & Digital Twins Hub</span>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
                3D Models & Simulations
              </h1>
              <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-2xl leading-relaxed">
                Step-by-step engineering walkthroughs with interactive 3D WebGL models, kinematics details, Fusion 360 designs, and downloadable print-ready STL components.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-80 shrink-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                placeholder="Search simulations, 3D models, tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-full pl-9 pr-4 py-2.5 text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Unified Controls Toolbar: Type Filter, Price Filter, and Sort By */}
          <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
            
            {/* Type Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setTypeFilter('all')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  typeFilter === 'all'
                    ? 'bg-gray-900 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                All Items ({unifiedItems.length})
              </button>
              <button
                onClick={() => setTypeFilter('simulation')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  typeFilter === 'simulation'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Simulations ({simCount})</span>
              </button>
              <button
                onClick={() => setTypeFilter('model')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  typeFilter === 'model'
                    ? 'bg-[#0B2447] text-[#B6FFFA] shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Models ({modelCount})</span>
              </button>
            </div>

            {/* Right Side: Price filter pills and Sort Dropdown */}
            <div className="flex flex-wrap items-center gap-3">
              
              {/* Price Filter Pills */}
              <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium text-gray-600">
                <button
                  onClick={() => setPriceFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    priceFilter === 'all' ? 'bg-white text-gray-900 font-semibold shadow-xs' : 'hover:text-gray-900'
                  }`}
                >
                  All Prices
                </button>
                <button
                  onClick={() => setPriceFilter('free')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    priceFilter === 'free' ? 'bg-white text-emerald-600 font-semibold shadow-xs' : 'hover:text-gray-900'
                  }`}
                >
                  Free
                </button>
                <button
                  onClick={() => setPriceFilter('paid')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    priceFilter === 'paid' ? 'bg-white text-blue-600 font-semibold shadow-xs' : 'hover:text-gray-900'
                  }`}
                >
                  Paid
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                <span className="font-medium">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-gray-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-xs"
                >
                  <option value="newest">Newest First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grow w-full">
        {processedItems.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 p-8 shadow-xs">
            <Layers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900">No items match your criteria</h3>
            <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
              Try adjusting your search query, selecting &quot;All Items&quot;, or removing price filters.
            </p>
            <button
              onClick={() => {
                setTypeFilter('all');
                setPriceFilter('all');
                setSearchQuery('');
              }}
              className="mt-5 px-4 py-2 bg-gray-900 text-white rounded-full text-xs font-semibold hover:bg-gray-800 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {processedItems.map((item) => (
              <article
                key={`${item.itemType}-${item.id}`}
                className="group bg-white rounded-2xl border border-gray-200/80 hover:border-blue-500/50 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
              >
                {/* Media / Thumbnail */}
                <div className="relative h-52 bg-gray-100 overflow-hidden shrink-0">
                  {item.itemType === 'simulation' ? (
                    <Link href={`/simulation/${item.slug}`} className="block w-full h-full">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 bg-gray-50">
                          <Cpu className="w-12 h-12 stroke-[1.2]" />
                        </div>
                      )}
                    </Link>
                  ) : (
                    <div 
                      onClick={() => handleOpen3DPreview(item.raw)}
                      className="w-full h-full cursor-pointer relative group/thumb"
                      title="Click to inspect 3D model in Three.js (Free)"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 bg-gray-50">
                          <Box className="w-12 h-12 stroke-[1.2]" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-semibold backdrop-blur-xs">
                        <Box className="w-4 h-4 text-[#B6FFFA]" />
                        <span>Inspect in 3D (Free)</span>
                      </div>
                    </div>
                  )}

                  {/* Type Badge (Top Left) */}
                  <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase backdrop-blur-xs shadow-xs border">
                    {item.itemType === 'simulation' ? (
                      <span className="bg-blue-600 text-white px-2 py-0.5 rounded flex items-center gap-1">
                        <Cpu className="w-3 h-3" />
                        <span>Simulation Guide</span>
                      </span>
                    ) : (
                      <span className="bg-[#0B2447] text-[#B6FFFA] px-2 py-0.5 rounded flex items-center gap-1">
                        <Box className="w-3 h-3" />
                        <span>3D STL Model</span>
                      </span>
                    )}
                  </div>

                  {/* Price Tag (Top Right) */}
                  {item.price > 0 ? (
                    <span className="absolute top-3 right-3 bg-emerald-600 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-sm flex items-center gap-0.5 font-mono">
                      ₹{item.price}
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 bg-gray-900/80 backdrop-blur-xs text-white px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      Free
                    </span>
                  )}
                </div>

                {/* Card Content */}
                <div className="p-5 flex flex-col grow justify-between space-y-4">
                  <div className="space-y-2">
                    {item.itemType === 'simulation' ? (
                      <Link href={`/simulation/${item.slug}`}>
                        <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {item.title}
                        </h2>
                      </Link>
                    ) : (
                      <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {item.title}
                      </h2>
                    )}

                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Metadata Row */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                    <span className="font-medium text-gray-600 truncate max-w-[140px]">
                      {item.itemType === 'simulation' ? `By ${item.author}` : 'CAD STL Asset'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.itemType === 'simulation' ? (
                        <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded text-[11px]">
                          {item.stepsCount || 0} Steps
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded text-[11px]">
                          3D Printable
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="pt-1">
                    {item.itemType === 'simulation' ? (
                      // Simulation Action: Always viewable for free!
                      <div className="space-y-1.5 w-full">
                        <Link
                          href={`/simulation/${item.slug}`}
                          className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gray-900 hover:bg-gray-800 text-white transition-colors flex items-center justify-center gap-1.5 active:scale-98 shadow-xs"
                        >
                          <span>{item.isPurchased ? '✓ Owned • View Simulation' : 'Explore Simulation & 3D Guide'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        <div className="flex items-center justify-between text-[11px] px-1 text-gray-500 font-medium">
                          <span className="flex items-center gap-1 text-blue-600">
                            <Eye className="w-3 h-3" /> Free 3D & Steps
                          </span>
                          {item.price > 0 ? (
                            <span className="text-gray-700 font-mono">
                              CAD Download: ₹{item.price}
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">
                              Free CAD Files
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      // 3D Model Action: Free 3D view in modal + Download/Buy
                      <div className="grid grid-cols-2 gap-2 w-full">
                        <button
                          onClick={() => handleOpen3DPreview(item.raw)}
                          disabled={loading3DPreviewId === item.id}
                          className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 disabled:opacity-50"
                          title="Inspect 3D model in Three.js (Free)"
                        >
                          {loading3DPreviewId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Box className="w-3.5 h-3.5" />
                          )}
                          <span>3D View</span>
                        </button>

                        {item.price <= 0 || item.isPurchased ? (
                          <button
                            onClick={() => handleDownloadSTL(item.raw)}
                            disabled={downloadingModelId === item.id}
                            className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 disabled:opacity-50 shadow-xs"
                            title="Download STL File"
                          >
                            {downloadingModelId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>Download</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleBuySTL(item.raw)}
                            disabled={purchasingModelId === item.id}
                            className="py-2.5 px-3 rounded-xl text-xs font-bold bg-[#0B2447] hover:bg-[#19376D] text-[#B6FFFA] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 disabled:opacity-50 shadow-xs"
                            title={`Buy STL File for ₹${item.price}`}
                          >
                            {purchasingModelId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShoppingCart className="w-3.5 h-3.5" />
                            )}
                            <span>₹{item.price}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* 3D Model Free Preview Modal */}
      {active3DPreview && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-4xl max-h-[85vh] sm:max-h-[88vh] shadow-2xl border border-gray-200 flex flex-col relative overflow-hidden my-auto">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-4 px-5 sm:px-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 truncate max-w-xs sm:max-w-md">
                    {active3DPreview.model.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-500 truncate">
                    Interactive Three.js 3D Inspection • Free to View
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActive3DPreview(null)}
                className="p-1.5 sm:p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
                title="Close 3D Viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3D Canvas Body (Responsive auto-fill) */}
            <div className="relative flex-1 w-full bg-[#f3f4f6] overflow-hidden" style={{ minHeight: '350px', height: '52vh' }}>
              <Interactive3DViewer
                modelUrl={active3DPreview.viewUrl}
                modelName={`${active3DPreview.model.title}.stl`}
                fileFormat="stl"
                className="h-full w-full rounded-none border-0"
                isDownloadLocked={
                  Number(active3DPreview.model.price || 0) > 0 &&
                  !purchasedModelIds.includes(active3DPreview.model.id)
                }
                onDownload={() => {
                  const isLocked = Number(active3DPreview.model.price || 0) > 0 &&
                    !purchasedModelIds.includes(active3DPreview.model.id);
                  if (isLocked) {
                    handleBuySTL(active3DPreview.model);
                  } else {
                    handleDownloadSTL(active3DPreview.model);
                  }
                }}
                downloadLabel={
                  Number(active3DPreview.model.price || 0) > 0 &&
                  !purchasedModelIds.includes(active3DPreview.model.id)
                    ? `Unlock Download (₹${active3DPreview.model.price})`
                    : 'Download STL'
                }
              />
            </div>

            {/* Modal Footer / Info Bar (Always fully visible, shrink-0) */}
            <div className="p-3 sm:p-3.5 px-5 sm:px-6 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shrink-0">
              <span className="text-gray-500 text-[11px] sm:text-xs text-center sm:text-left">
                Rotate with left click, pan with right click, zoom with scroll wheel or buttons.
              </span>
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                {(Number(active3DPreview.model.price || 0) > 0 &&
                  !purchasedModelIds.includes(active3DPreview.model.id)) ? (
                  <button
                    onClick={() => handleBuySTL(active3DPreview.model)}
                    disabled={purchasingModelId === active3DPreview.model.id}
                    className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Unlock Raw STL • ₹{active3DPreview.model.price}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleDownloadSTL(active3DPreview.model)}
                    disabled={downloadingModelId === active3DPreview.model.id}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download STL File</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Confirmation Modal */}
      {paymentConfirmation && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center space-y-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <span className="inline-block text-[11px] font-mono font-bold tracking-wider uppercase text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                Payment Confirmed
              </span>
              <h3 className="text-2xl font-black text-gray-900">Access Unlocked!</h3>
              <p className="text-sm text-gray-600">
                You now have full lifetime access to <strong className="text-gray-900">{paymentConfirmation.item.title}</strong>.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs text-gray-600 space-y-2 text-left font-mono">
              <div className="flex justify-between">
                <span className="text-gray-400">Transaction ID:</span>
                <span className="font-semibold text-gray-800 truncate max-w-[180px]">{paymentConfirmation.paymentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Amount Paid:</span>
                <span className="font-bold text-emerald-600">₹{paymentConfirmation.item.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Access Status:</span>
                <span className="text-blue-600 font-semibold">Lifetime Active</span>
              </div>
            </div>

            <div className="space-y-2">
              {paymentConfirmation.item.itemType === 'simulation' ? (
                <Link
                  href={`/simulation/${paymentConfirmation.item.slug}`}
                  onClick={() => setPaymentConfirmation(null)}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Open Simulation Guide & 3D Viewer</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  onClick={() => {
                    handleDownloadSTL(paymentConfirmation.item.raw);
                    setPaymentConfirmation(null);
                  }}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download STL File</span>
                </button>
              )}
              <button
                onClick={() => setPaymentConfirmation(null)}
                className="w-full py-2.5 text-xs text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
              >
                Close & Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal for Unauthenticated Users */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          if (pendingAction) {
            setTimeout(() => {
              pendingAction();
              setPendingAction(null);
            }, 400);
          }
        }}
      />

      <Footer />
    </div>
  );
}

export default function SimulationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading 3D & Simulation Hub...</p>
      </div>
    }>
      <SimulationHubContent />
    </Suspense>
  );
}
