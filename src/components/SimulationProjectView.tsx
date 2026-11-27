"use client";

import React, { useState } from 'react';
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
  Sparkles
} from 'lucide-react';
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

        {/* 4. Supplies / Prerequisites Section */}
        {project.supplies && project.supplies.length > 0 && (
          <section className="pt-4">
            <div className="w-16 h-0.5 bg-gray-200 mx-auto mb-8"></div>
            
            <div className="bg-gray-50/80 rounded-2xl p-6 sm:p-8 border border-gray-200 space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight text-center">
                Supplies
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

        {/* 5. Dynamic Step-by-Step Sections */}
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

                {/* Embedded 3D Viewer (If step has a 3D model attached) */}
                {step.model_url && (
                  <div className="space-y-2 pt-2">
                    <Interactive3DViewer 
                      modelUrl={step.model_url}
                      modelName={step.model_name || `step_${step.step_number || index + 1}_model.stl`}
                      fileFormat={step.model_format || undefined}
                    />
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
    </div>
  );
}
