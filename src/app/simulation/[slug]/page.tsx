"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import SimulationProjectView, { SimulationProject } from '@/components/SimulationProjectView';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function SimulationDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const router = useRouter();

  const [project, setProject] = useState<SimulationProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;

    const fetchSimulation = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: dbError } = await supabase
          .from('simulations')
          .select('*')
          .eq('slug', slug)
          .single();

        if (dbError) throw dbError;
        if (!data) throw new Error("Simulation not found");

        setProject(data);
      } catch (err: any) {
        console.error("Error fetching simulation:", err);
        setError(err.message || "Failed to load simulation guide.");
      } finally {
        setLoading(false);
      }
    };

    fetchSimulation();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading simulation project guide...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center gap-4">
        <div className="w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Project Not Found</h2>
        <p className="text-sm text-gray-500 max-w-md">
          {error || "The requested simulation project could not be found."}
        </p>
        <Link 
          href="/simulation"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Simulations</span>
        </Link>
      </div>
    );
  }

  return <SimulationProjectView project={project} />;
}
