"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import SimulationProjectView, { SimulationProject } from '@/components/SimulationProjectView';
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
  Filter
} from 'lucide-react';
import Footer from '@/components/Footer';

export default function SimulationPage() {
  const [simulations, setSimulations] = useState<SimulationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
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
  }, []);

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

                  {/* View Button */}
                  <Link
                    href={`/simulation/${sim.slug}`}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 active:scale-98 ${
                      Number(sim.price || 0) > 0 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs' 
                        : 'bg-gray-900 hover:bg-gray-800 text-white'
                    }`}
                  >
                    <span>{Number(sim.price || 0) > 0 ? `Unlock Guide • ₹${sim.price}` : 'View Free Guide'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
