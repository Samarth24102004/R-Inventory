"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  Heart, 
  Bookmark, 
  Download, 
  Printer, 
  Share2, 
  Eye, 
  Calendar, 
  User, 
  Check, 
  Box, 
  ArrowLeft,
  ChevronRight,
  Search,
  Sparkles,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import AuthModal from '@/components/AuthModal';
import Interactive3DViewer from '@/components/Interactive3DViewer';

export interface SimulationStepNote {
  label: string;
  value: string;
}

export interface SimulationStep {
  id: string;
  step_number: number;
  title: string;
  description: string;
  images: string[];
  model_url?: string | null;
  model_name?: string | null;
  model_format?: 'stl' | 'glb' | 'gltf' | null;
  notes?: SimulationStepNote[];
}

export interface SimulationProject {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  description: string;
  price?: number;
  hero_image: string;
  supplies: string[];
  steps: SimulationStep[];
  views_count?: number;
  likes_count?: number;
  status?: string;
  created_at?: string;
}

interface SimulationProjectViewProps {
  project: SimulationProject;
  allProjects?: SimulationProject[];
}

export default function SimulationProjectView({ project, allProjects = [] }: SimulationProjectViewProps) {
  const [likes, setLikes] = useState(project.likes_count || 0);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasFavorited, setHasFavorited] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Authentication & Monetization State
  const [user, setUser] = useState<any>(null);
  const [hasPurchased, setHasPurchased] = useState<boolean>(Number(project.price || 0) <= 0);
  const [purchasing, setPurchasing] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState<{ paymentId: string } | null>(null);

  useEffect(() => {
    // 1. Load Razorpay script dynamically
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    // 2. Check access permissions
    const checkAccess = async () => {
      const isFree = Number(project.price || 0) <= 0;
      if (isFree) {
        setHasPurchased(true);
        return;
      }

      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      if (currentUser) {
        const { data: purchaseData } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', currentUser.id)
          .eq('simulation_id', project.id)
          .maybeSingle();

        if (purchaseData) {
          setHasPurchased(true);
        }
      }
    };

    checkAccess();

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [project.id, project.price]);

  const handleBuy = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (Number(project.price || 0) <= 0) {
      setHasPurchased(true);
      return;
    }

    setPurchasing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setAuthModalOpen(true);
        return;
      }

      // 1. Create Razorpay order
      const res = await fetch('/api/razorpay/create-order-simulation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ simulationId: project.id })
      });

      const orderData = await res.json();
      if (orderData.error) throw new Error(orderData.error);

      // 2. Open Razorpay Checkout modal
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "RoS Inventory",
        description: `Lifetime access to ${project.title}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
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
              simulationId: project.id
            })
          });

          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            setHasPurchased(true);
            setPaymentSuccessData({ paymentId: response.razorpay_payment_id });
          } else {
            alert(`Payment Verification Failed: ${verifyData.error || 'Unknown error'}`);
          }
        },
        prefill: { email: user?.email },
        theme: { color: "#2563eb" }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to initiate payment");
    } finally {
      setPurchasing(false);
    }
  };

  const handleLike = () => {
    if (!hasLiked) {
      setLikes(prev => prev + 1);
      setHasLiked(true);
    } else {
      setLikes(prev => Math.max(0, prev - 1));
      setHasLiked(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const formattedDate = project.created_at 
    ? new Date(project.created_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : '';

  return (
    <div className="min-h-screen bg-white text-gray-900 selection:bg-blue-100 selection:text-blue-900 pb-24 font-sans">
      
      {/* Top Breadcrumb & Utility Bar */}
      <div className="border-b border-gray-200 bg-gray-50/70 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2 overflow-hidden">
            <Link 
              href="/simulation" 
              className="hover:text-blue-600 flex items-center gap-1 shrink-0 font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Simulations</span>
            </Link>
            <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
            <span className="text-gray-400 shrink-0">{project.category || '3D Design'}</span>
            <ChevronRight className="w-3 h-3 text-gray-300 shrink-0 hidden sm:inline" />
            <span className="text-gray-800 font-medium truncate hidden sm:inline">{project.title}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 hover:bg-gray-100 text-gray-700 transition-colors cursor-pointer"
              title="Share Link"
            >
              {copiedLink ? <Check className="w-3 h-3 text-green-600" /> : <Share2 className="w-3 h-3" />}
              <span>{copiedLink ? 'Copied' : 'Share'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 hover:bg-gray-100 text-gray-700 transition-colors cursor-pointer"
            >
              <Printer className="w-3 h-3" />
              <span>Save PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-10">

        {/* 1. Header Section */}
        <header className="space-y-4">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-gray-900 leading-snug">
            {project.title}
          </h1>

          {/* Author & Meta Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-gray-500 pb-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-gray-700 font-medium">
                By <span className="text-blue-600 font-semibold">{project.author || 'samarthkatageri2004'}</span>
              </span>
              <span>in <span className="text-gray-700">{project.category || '3D Design'}</span></span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-gray-400" />
                {project.views_count ? project.views_count.toLocaleString() : '0'}
              </span>
              <span>•</span>
              <button 
                onClick={handleLike} 
                className="flex items-center gap-1 hover:text-red-500 transition-colors cursor-pointer"
              >
                <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                <span>{likes}</span>
              </button>
            </div>

            {formattedDate && (
              <span className="text-xs text-gray-400">
                Published on {formattedDate}
              </span>
            )}
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex items-center gap-2 pt-1 border-t border-gray-200">
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-gray-300 hover:bg-gray-50 text-xs font-medium text-gray-700 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-gray-500" />
              <span>Save PDF</span>
            </button>
            <button 
              onClick={() => setHasFavorited(!hasFavorited)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                hasFavorited 
                  ? 'border-amber-300 bg-amber-50 text-amber-800' 
                  : 'border-gray-300 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${hasFavorited ? 'text-amber-500 fill-amber-500' : 'text-gray-500'}`} />
              <span>{hasFavorited ? 'Favorited' : 'Favorite'}</span>
            </button>
          </div>
        </header>

        {/* 2. Hero Showcase Image */}
        {project.hero_image && (
          <div className="w-full rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={project.hero_image} 
              alt={project.title}
              className="w-full h-auto max-h-[500px] object-contain mx-auto block bg-black/5"
            />
          </div>
        )}

        {/* Unlocked Access Banner */}
        {Number(project.price || 0) > 0 && hasPurchased && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>You have unlocked full lifetime access to this simulation guide and interactive 3D files.</span>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Unlocked
            </span>
          </div>
        )}

        {/* 3. Project Overview / Introduction */}
        {project.description && (
          <div className="prose prose-gray max-w-none text-gray-700 text-sm sm:text-base leading-relaxed space-y-4">
            {project.description.split('\n\n').map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        )}

        {/* CAD Downloads Access Banner (Shown when simulation is paid and unpurchased) */}
        {!hasPurchased && Number(project.price || 0) > 0 && (
          <section className="my-8 rounded-3xl bg-linear-to-b from-gray-900 to-gray-950 text-white p-6 sm:p-8 border border-gray-800 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 text-center md:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
                  <Download className="w-3.5 h-3.5" />
                  <span>CAD & 3D Print Downloads</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  Download Full CAD & 3D Printable STL Files
                </h3>
                <p className="text-xs sm:text-sm text-gray-400 max-w-xl leading-relaxed">
                  Interactive 3D WebGL viewers, kinematics, and build instructions below are <strong className="text-emerald-400">100% free to view</strong>. Unlock offline CAD STL & GLB files for 3D printing and editing.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-end gap-2 shrink-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-white">₹{project.price}</span>
                  <span className="text-xs text-gray-400">One-time payment</span>
                </div>
                <button
                  onClick={handleBuy}
                  disabled={purchasing}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold text-xs sm:text-sm shadow-lg hover:shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
                >
                  {purchasing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Opening Payment...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Unlock CAD Downloads • ₹{project.price}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 4. Supplies / Prerequisites Section (Free to view) */}
        {project.supplies && project.supplies.length > 0 && (
          <section className="pt-4">
            <div className="w-16 h-0.5 bg-gray-200 mx-auto mb-8"></div>
            
            <div className="bg-gray-50/80 rounded-2xl p-6 sm:p-8 border border-gray-200 space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight text-center">
                Supplies & Tools
              </h2>
              
              <ul className="space-y-2 text-sm text-gray-700 max-w-xl mx-auto">
                {project.supplies.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-gray-400 mt-1.5">•</span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 5. Dynamic Step-by-Step Sections (Free to view) */}
        {project.steps && project.steps.length > 0 && (
          <div className="space-y-14 pt-4">
            {project.steps.map((step, index) => (
              <article key={step.id || index} className="space-y-6 scroll-mt-20">
                {/* Step Divider */}
                <div className="w-16 h-0.5 bg-gray-200 mx-auto"></div>

                {/* Step Title Header */}
                <div className="text-center space-y-1">
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                    Step {step.step_number || index + 1}: {step.title}
                  </h3>
                </div>

                {/* Step Images Gallery */}
                {step.images && step.images.length > 0 && (
                  <div className={`grid gap-4 ${step.images.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                    {step.images.map((imgUrl, imgIdx) => (
                      <div 
                        key={imgIdx} 
                        className="rounded-xl overflow-hidden border border-gray-200 bg-gray-100 shadow-xs"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                          src={imgUrl} 
                          alt={`${step.title} image ${imgIdx + 1}`}
                          className="w-full h-auto object-contain block max-h-[380px] mx-auto"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Step Description */}
                {step.description && (
                  <div className="prose prose-gray max-w-none text-gray-700 text-sm sm:text-base leading-relaxed space-y-3">
                    {step.description.split('\n\n').map((paragraph, pIdx) => (
                      <p key={pIdx} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}

                {/* Embedded 3D Viewer (Free to inspect with Three.js orbit controls) */}
                {step.model_url && (
                  <div className="space-y-3 pt-2">
                    <Interactive3DViewer 
                      modelUrl={step.model_url}
                      modelName={step.model_name || `step_${step.step_number || index + 1}_model.stl`}
                      fileFormat={step.model_format || undefined}
                      isDownloadLocked={!hasPurchased && Number(project.price || 0) > 0}
                      onDownload={!hasPurchased && Number(project.price || 0) > 0 ? handleBuy : undefined}
                      downloadLabel={!hasPurchased && Number(project.price || 0) > 0 ? `Unlock Download (₹${project.price})` : undefined}
                    />

                    {/* Step CAD Download Action Bar */}
                    {!hasPurchased && Number(project.price || 0) > 0 ? (
                      <div className="bg-blue-50/80 border border-blue-200/90 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
                        <div className="flex items-center gap-2.5 text-gray-700">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                            <Lock className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-gray-900 block">Download {step.model_name || 'CAD 3D Model'} (.stl)</span>
                            <span className="text-gray-500">Free to inspect in 3D above. Unlock raw STL/GLB files for offline printing and modifying.</span>
                          </div>
                        </div>
                        <button
                          onClick={handleBuy}
                          disabled={purchasing}
                          className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 active:scale-98"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Unlock CAD File • ₹{project.price}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
                        <div className="flex items-center gap-2 text-emerald-800">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold">CAD Download Access Active: {step.model_name || '3D STL file'} is ready to download.</span>
                        </div>
                        <a
                          href={step.model_url}
                          download={step.model_name || `step_${step.step_number || index + 1}_model.stl`}
                          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xs shrink-0 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download {step.model_name || 'STL File'}</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Step Notes / Parameters (e.g. 3D Printing settings) */}
                {step.notes && step.notes.length > 0 && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-2 text-xs sm:text-sm">
                    <p className="font-semibold text-gray-900 uppercase tracking-wider text-[11px]">
                      Recommended Parameters / Technical Specs:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {step.notes.map((note, noteIdx) => (
                        <div key={noteIdx} className="flex items-baseline justify-between border-b border-gray-200/60 pb-1 text-gray-700">
                          <span className="font-medium text-gray-500">{note.label}:</span>
                          <span className="font-semibold text-gray-900 text-right">{note.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {/* 6. Community Footer Box ("I Made It!") */}
        <section className="pt-10 border-t border-gray-200 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-lg font-bold text-gray-900">
            Did you build or simulate this project?
          </h4>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
            Share your modifications, CAD renders, or physical 3D prints with the community.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button 
              onClick={handleLike}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                hasLiked 
                  ? 'bg-red-500 text-white hover:bg-red-600' 
                  : 'bg-gray-900 text-white hover:bg-gray-800'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-white' : ''}`} />
              <span>{hasLiked ? 'Favorited' : 'Favorite Project'}</span>
            </button>
            <button 
              onClick={handleShare}
              className="px-5 py-2.5 rounded-full border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </section>

      </div>

      {/* Payment Confirmation Modal */}
      {paymentSuccessData && (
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
                You now have full lifetime access to <strong className="text-gray-900">{project.title}</strong> and all 3D CAD models.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs text-gray-600 space-y-2 text-left font-mono">
              <div className="flex justify-between">
                <span className="text-gray-400">Transaction ID:</span>
                <span className="font-semibold text-gray-800 truncate max-w-[180px]">{paymentSuccessData.paymentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Amount Paid:</span>
                <span className="font-bold text-emerald-600">₹{project.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Access Status:</span>
                <span className="text-blue-600 font-semibold">Lifetime Active</span>
              </div>
            </div>

            <button
              onClick={() => {
                setPaymentSuccessData(null);
                setHasPurchased(true);
              }}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Explore 3D Model & Guide Now</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Auth Modal for Unauthenticated Purchases */}
      <AuthModal 
        isOpen={authModalOpen} 
        onClose={() => setAuthModalOpen(false)} 
        onSuccess={() => {
          setAuthModalOpen(false);
          // Re-trigger buy after login
          setTimeout(handleBuy, 400);
        }} 
      />
    </div>
  );
}
