"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import SimulationProjectView, { SimulationProject } from '@/components/SimulationProjectView';
import AuthModal from '@/components/AuthModal';
import { 
  Play, 
  Search, 
  Box, 
  ArrowRight, 
  Loader2, 
  Sparkles, 
  Eye, 
  Heart, 
  Clock, 
  ChevronRight,
  Filter,
  Lock,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import Footer from '@/components/Footer';

export default function SimulationPage() {
  const router = useRouter();
  const [simulations, setSimulations] = useState<SimulationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Authentication & Payment State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [purchasedSimulationIds, setPurchasedSimulationIds] = useState<string[]>([]);
  const [purchasingSimId, setPurchasingSimId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [pendingSim, setPendingSim] = useState<SimulationProject | null>(null);
  const [paymentConfirmation, setPaymentConfirmation] = useState<{
    simulation: SimulationProject;
    paymentId: string;
  } | null>(null);

  useEffect(() => {
    // 1. Load Razorpay script dynamically
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    // 2. Fetch User & Purchases
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (user) {
        const { data: purchases } = await supabase
          .from('purchases')
          .select('simulation_id')
          .eq('user_id', user.id);

        if (purchases) {
          setPurchasedSimulationIds(purchases.map(p => p.simulation_id).filter(Boolean));
        }
      }
    };

    checkUser();

    // 3. Fetch Simulations
    const fetchSimulations = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('simulations')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          setSimulations(data);
        } else {
          setSimulations([]);
        }
      } catch (err) {
        console.error("Error loading simulations:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSimulations();

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleUnlockSimulation = async (sim: SimulationProject) => {
    if (!currentUser) {
      setPendingSim(sim);
      setAuthModalOpen(true);
      return;
    }

    const price = Number(sim.price || 0);
    if (price <= 0 || purchasedSimulationIds.includes(sim.id)) {
      router.push(`/simulation/${sim.slug}`);
      return;
    }

    setPurchasingSimId(sim.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setPendingSim(sim);
        setAuthModalOpen(true);
        return;
      }

      // 1. Create order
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

      // 2. Open Razorpay Checkout modal
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "RoS Inventory",
        description: `Lifetime access to ${sim.title}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            // 3. Verify Payment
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
              setPurchasedSimulationIds(prev => [...prev, sim.id]);
              setPaymentConfirmation({
                simulation: sim,
                paymentId: response.razorpay_payment_id
              });
            } else {
              alert(`Payment verification failed: ${verifyData.error || 'Please contact support.'}`);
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
      console.error("Razorpay error:", err);
      alert(err.message || "Failed to initiate payment gateway");
    } finally {
      setPurchasingSimId(null);
    }
  };

  // Categories
  const categories = ['All', ...Array.from(new Set(simulations.map(s => s.category).filter(Boolean)))];

  const filteredSimulations = simulations.filter(sim => {
    const matchesSearch = 
      sim.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sim.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sim.supplies?.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'All' || sim.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading simulation projects...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 selection:bg-blue-100 flex flex-col font-sans">
      
      {/* Top Banner */}
      <div className="bg-white border-b border-gray-200 pt-28 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <Sparkles className="w-4 h-4" />
            <span>Interactive 3D & Digital Twin Guides</span>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
                Robotics & CAD Simulations
              </h1>
              <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-2xl leading-relaxed">
                Step-by-step engineering walkthroughs with interactive 3D WebGL models, kinematics details, Fusion 360 designs, and printable STL components.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                placeholder="Search simulations, tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-full pl-9 pr-4 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          {categories.length > 1 && (
            <div className="flex items-center gap-2 pt-4 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-gray-900 text-white font-semibold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Body Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grow w-full">
        {filteredSimulations.length === 0 ? (
          /* Empty State */
          <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center max-w-xl mx-auto shadow-xs my-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Play className="w-7 h-7 ml-0.5" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
              Simulation Projects Coming Soon
            </h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              Interactive 3D simulation walkthroughs and Fusion 360 models are currently being prepared. Check out our open hardware packages and 3D models in the meantime.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link 
                href="/projects"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold transition-colors"
              >
                <span>Browse Projects</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link 
                href="/3d-models"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs font-semibold transition-colors"
              >
                <span>Explore 3D Models</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Projects Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredSimulations.map((sim) => (
              <article 
                key={sim.id}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col group"
              >
                {/* Hero Thumbnail */}
                <Link 
                  href={`/simulation/${sim.slug}`} 
                  className="aspect-16/10 bg-gray-100 relative overflow-hidden block"
                >
                  {sim.hero_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={sim.hero_image} 
                      alt={sim.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Box className="w-12 h-12 stroke-[1.2]" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-md text-[10px] font-bold text-gray-800 tracking-wider uppercase border border-gray-200">
                    {sim.category || '3D Design'}
                  </span>

                  {/* Price Tag */}
                  {Number(sim.price || 0) > 0 ? (
                    <span className="absolute top-3 right-3 bg-emerald-600 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-sm flex items-center gap-0.5">
                      <span>₹{sim.price}</span>
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 bg-gray-900/80 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                      Free
                    </span>
                  )}
                </Link>

                {/* Content */}
                <div className="p-5 flex flex-col grow justify-between space-y-4">
                  <div className="space-y-2">
                    <Link href={`/simulation/${sim.slug}`}>
                      <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                        {sim.title}
                      </h2>
                    </Link>

                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                      {sim.description || 'Interactive simulation and CAD walkthrough.'}
                    </p>
                  </div>

                  {/* Metadata, Step Count & Price */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                    <span className="font-medium text-gray-600">
                      By {sim.author || 'Admin'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {Number(sim.price || 0) > 0 && (
                        <span className="font-bold text-emerald-600 text-xs">
                          ₹{sim.price}
                        </span>
                      )}
                      <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded text-[11px]">
                        {sim.steps?.length || 0} Steps
                      </span>
                    </div>
                  </div>

                  {/* Action Button */}
                  {Number(sim.price || 0) <= 0 || purchasedSimulationIds.includes(sim.id) ? (
                    <Link
                      href={`/simulation/${sim.slug}`}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gray-900 hover:bg-gray-800 text-white transition-colors flex items-center justify-center gap-1.5 active:scale-98"
                    >
                      <span>{purchasedSimulationIds.includes(sim.id) ? '✓ Unlocked • View Guide' : 'View Free Guide'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <div className="space-y-1.5 w-full">
                      <button
                        onClick={() => handleUnlockSimulation(sim)}
                        disabled={purchasingSimId === sim.id}
                        className="w-full py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md hover:shadow-blue-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
                      >
                        {purchasingSimId === sim.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Opening Payment...</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            <span>Unlock Guide • ₹{sim.price}</span>
                          </>
                        )}
                      </button>
                      <Link
                        href={`/simulation/${sim.slug}`}
                        className="block text-center text-[11px] font-medium text-gray-500 hover:text-blue-600 transition-colors"
                      >
                        Preview details & 3D info →
                      </Link>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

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
                You now have full lifetime access to <strong className="text-gray-900">{paymentConfirmation.simulation.title}</strong> and all 3D models.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs text-gray-600 space-y-2 text-left font-mono">
              <div className="flex justify-between">
                <span className="text-gray-400">Transaction ID:</span>
                <span className="font-semibold text-gray-800 truncate max-w-[180px]">{paymentConfirmation.paymentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Amount Paid:</span>
                <span className="font-bold text-emerald-600">₹{paymentConfirmation.simulation.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Access Status:</span>
                <span className="text-blue-600 font-semibold">Lifetime Active</span>
              </div>
            </div>

            <div className="space-y-2">
              <Link
                href={`/simulation/${paymentConfirmation.simulation.slug}`}
                onClick={() => setPaymentConfirmation(null)}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open Simulation Guide & 3D Viewer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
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
          if (pendingSim) {
            setTimeout(() => handleUnlockSimulation(pendingSim), 400);
          }
        }}
      />

      <Footer />
    </div>
  );
}
