"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Upload, Plus, CircuitBoard, Lightbulb, Mail, CheckCircle2, Box, Image as ImageIcon, FileBox, Loader2, Video, Cpu, Code2, Film, BarChart3, Trash2, ExternalLink, BookOpen, Terminal, Play, ArrowUp, ArrowDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatProjectDescription } from '@/lib/data';
import AdminHeaderLayout from '@/components/AdminHeaderLayout';
import Link from 'next/link';

export default function AdminUploadPage() {
  const searchParams = useSearchParams();
  const [uploadType, setUploadType] = useState<'project' | 'model' | 'manual' | 'simulation'>('project');

  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam === 'simulation') setUploadType('simulation');
    else if (typeParam === 'model') setUploadType('model');
    else if (typeParam === 'manual') setUploadType('manual');
  }, [searchParams]);

  // Simulation / Interactive 3D Guide Specific States
  interface SimStepNote {
    label: string;
    value: string;
  }

  interface AdminSimStep {
    id: string;
    step_number: number;
    title: string;
    description: string;
    imageFiles: File[];
    modelFile: File | null;
    modelFormat: 'stl' | 'glb' | 'gltf';
    notes: SimStepNote[];
    addTo3DModels?: boolean;
    modelPrice?: string;
  }

  const [simTitle, setSimTitle] = useState('');
  const [simCategory, setSimCategory] = useState('3D Design');
  const [simAuthor, setSimAuthor] = useState('samarthkatageri2004');
  const [simPrice, setSimPrice] = useState('0');
  const [simDescription, setSimDescription] = useState('');
  const [simHeroImageFile, setSimHeroImageFile] = useState<File | null>(null);
  const [simSupplies, setSimSupplies] = useState<string[]>(['']);
  const [simSteps, setSimSteps] = useState<AdminSimStep[]>([
    {
      id: 'step-1',
      step_number: 1,
      title: '',
      description: '',
      imageFiles: [],
      modelFile: null,
      modelFormat: 'stl',
      notes: []
    }
  ]);

  const addSupplyItem = () => {
    setSimSupplies(prev => [...prev, '']);
  };

  const updateSupplyItem = (index: number, val: string) => {
    setSimSupplies(prev => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  };

  const removeSupplyItem = (index: number) => {
    setSimSupplies(prev => prev.filter((_, i) => i !== index));
  };

  const addSimStep = () => {
    setSimSteps(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        step_number: prev.length + 1,
        title: `Step ${prev.length + 1}`,
        description: '',
        imageFiles: [],
        modelFile: null,
        modelFormat: 'stl',
        notes: []
      }
    ]);
  };

  const removeSimStep = (id: string) => {
    if (simSteps.length <= 1) return;
    setSimSteps(prev => prev.filter(s => s.id !== id).map((s, idx) => ({ ...s, step_number: idx + 1 })));
  };

  const moveSimStep = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= simSteps.length) return;
    const updated = [...simSteps];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setSimSteps(updated.map((s, idx) => ({ ...s, step_number: idx + 1 })));
  };

  const updateSimStep = (id: string, field: keyof AdminSimStep, val: any) => {
    setSimSteps(prev => prev.map(s => s.id === id ? { ...s, [field]: val } : s));
  };

  const addSimStepNote = (stepId: string) => {
    setSimSteps(prev => prev.map(s => {
      if (s.id !== stepId) return s;
      return {
        ...s,
        notes: [...s.notes, { label: '', value: '' }]
      };
    }));
  };

  const updateSimStepNote = (stepId: string, noteIndex: number, field: 'label' | 'value', val: string) => {
    setSimSteps(prev => prev.map(s => {
      if (s.id !== stepId) return s;
      const updatedNotes = [...s.notes];
      updatedNotes[noteIndex] = { ...updatedNotes[noteIndex], [field]: val };
      return { ...s, notes: updatedNotes };
    }));
  };

  const removeSimStepNote = (stepId: string, noteIndex: number) => {
    setSimSteps(prev => prev.map(s => {
      if (s.id !== stepId) return s;
      return {
        ...s,
        notes: s.notes.filter((_, idx) => idx !== noteIndex)
      };
    }));
  };

  // Shared States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [softwareDescription, setSoftwareDescription] = useState('');
  const [hardwareDescription, setHardwareDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [hardwareList, setHardwareList] = useState<{ component: string; quantity: string; description: string; buy_url: string }[]>([
    { component: '', quantity: '1', description: '', buy_url: '' }
  ]);

  // Manual Specific States
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState<'SETUP' | 'COMMANDS' | 'HARDWARE' | 'TUTORIALS' | 'TROUBLESHOOTING'>('SETUP');
  const [manualSummary, setManualSummary] = useState('');
  const [manualNote, setManualNote] = useState('');
  
  interface ManualBlock {
    id: string;
    title: string;
    language: string;
    code: string;
    description: string;
    note: string;
    imageFile: File | null;
  }

  const [manualBlocks, setManualBlocks] = useState<ManualBlock[]>([
    {
      id: '1',
      title: 'Main Commands / Code Block',
      language: 'bash',
      code: '',
      description: '',
      note: '',
      imageFile: null
    }
  ]);

  const addManualBlock = () => {
    setManualBlocks((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        title: `Execution Block #${prev.length + 1}`,
        language: 'bash',
        code: '',
        description: '',
        note: '',
        imageFile: null
      }
    ]);
  };

  const updateManualBlock = (id: string, field: keyof ManualBlock, value: any) => {
    setManualBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  const removeManualBlock = (id: string) => {
    if (manualBlocks.length <= 1) return;
    setManualBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const addHardwareRow = () => {
    setHardwareList([...hardwareList, { component: '', quantity: '1', description: '', buy_url: '' }]);
  };

  const updateHardwareRow = (index: number, field: string, value: string) => {
    const updated = [...hardwareList];
    updated[index] = { ...updated[index], [field]: value };
    setHardwareList(updated);
  };

  const removeHardwareRow = (index: number) => {
    setHardwareList(hardwareList.filter((_, i) => i !== index));
  };

  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);
  const [previewVideoUrlInput, setPreviewVideoUrlInput] = useState('');
  const [previewVideoFile, setPreviewVideoFile] = useState<File | null>(null);
  const previewVideoFileRef = useRef<HTMLInputElement>(null);
  const [price, setPrice] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Project Specific States
  const [codeFile, setCodeFile] = useState<File | null>(null);
  const codeFileRef = useRef<HTMLInputElement>(null);
  const [circuitFile, setCircuitFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [previewImages, setPreviewImages] = useState<File[]>([]);
  const previewImagesRef = useRef<HTMLInputElement>(null);
  
  // Model Specific States
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [stlFile, setStlFile] = useState<File | null>(null);

  // Ideas State
  const [ideas, setIdeas] = useState<any[]>([]);
  const [loadingIdeas, setLoadingIdeas] = useState(true);

  useEffect(() => {
    const fetchIdeas = async () => {
      const { data, error } = await supabase
        .from('project_ideas')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error("Error fetching ideas:", error);
      }
      
      if (data) {
        setIdeas(data);
      }
      setLoadingIdeas(false);
    };

    fetchIdeas();
  }, []);

  const markAsDone = async (id: string) => {
    setIdeas(ideas.map(i => i.id === id ? { ...i, is_done: true } : i));
    
    const { error } = await supabase
      .from('project_ideas')
      .update({ is_done: true })
      .eq('id', id);
      
    if (error) {
      alert("Failed to update status");
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return alert("Please fill project title");
    if (!softwareDescription && !hardwareDescription && !description) {
      return alert("Please fill at least one description section (Software or Hardware)");
    }
    
    setIsSubmitting(true);
    
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const finalOverview = description.trim() || formatProjectDescription(softwareDescription, hardwareDescription);
    const shortDesc = (description.trim() || softwareDescription.trim() || hardwareDescription.trim()).substring(0, 120) + '...';

    // 1. Upload Full Demo Video if selected
    let finalVideoUrl = videoUrlInput.trim();
    if (videoFile) {
      const fileExt = videoFile.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { error: videoUploadErr } = await supabase.storage
        .from('project_videos')
        .upload(fileName, videoFile);
        
      if (!videoUploadErr) {
        const { data: urlData } = supabase.storage
          .from('project_videos')
          .getPublicUrl(fileName);
        finalVideoUrl = urlData.publicUrl;
      } else {
        console.error("Video upload error:", videoUploadErr);
        const { error: fallbackErr } = await supabase.storage
          .from('diagrams')
          .upload(fileName, videoFile);
        if (!fallbackErr) {
          const { data: fallbackUrlData } = supabase.storage
            .from('diagrams')
            .getPublicUrl(fileName);
          finalVideoUrl = fallbackUrlData.publicUrl;
        }
      }
    }

    // 2. Upload Preview Video if selected
    let finalPreviewVideoUrl = previewVideoUrlInput.trim();
    if (previewVideoFile) {
      const fileExt = previewVideoFile.name.split('.').pop();
      const fileName = `preview_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { error: videoUploadErr } = await supabase.storage
        .from('project_videos')
        .upload(fileName, previewVideoFile);
        
      if (!videoUploadErr) {
        const { data: urlData } = supabase.storage
          .from('project_videos')
          .getPublicUrl(fileName);
        finalPreviewVideoUrl = urlData.publicUrl;
      } else {
        const { error: fallbackErr } = await supabase.storage
          .from('project_previews')
          .upload(fileName, previewVideoFile);
        if (!fallbackErr) {
          const { data: fallbackUrlData } = supabase.storage
            .from('project_previews')
            .getPublicUrl(fileName);
          finalPreviewVideoUrl = fallbackUrlData.publicUrl;
        }
      }
    }

    let uploaded_code_url = '';
    if (codeFile) {
      const fileExt = codeFile.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('project_code')
        .upload(fileName, codeFile);
        
      if (uploadError) {
        alert(`Failed to upload code file: ${uploadError.message}`);
        setIsSubmitting(false);
        return;
      }
      
      const { data: urlData } = supabase.storage
        .from('project_code')
        .getPublicUrl(fileName);
        
      uploaded_code_url = urlData.publicUrl;
    }

    let circuit_diagram_url = null;
    if (circuitFile) {
      const fileExt = circuitFile.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('diagrams')
        .upload(fileName, circuitFile);
        
      if (uploadError) {
        alert(`Failed to upload diagram: ${uploadError.message}`);
        setIsSubmitting(false);
        return;
      }
      
      const { data: urlData } = supabase.storage
        .from('diagrams')
        .getPublicUrl(fileName);
        
      circuit_diagram_url = urlData.publicUrl;
    }

    let uploaded_preview_urls: string[] = [];
    if (previewImages.length > 0) {
      for (const img of previewImages) {
        const fileExt = img.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('project_previews')
          .upload(fileName, img);
          
        if (uploadError) {
          console.error("Preview image upload error:", uploadError);
        } else {
          const { data: urlData } = supabase.storage
            .from('project_previews')
            .getPublicUrl(fileName);
          uploaded_preview_urls.push(urlData.publicUrl);
        }
      }
    }

    const tagsArray = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const cleanHardware = hardwareList
      .filter(h => h.component.trim() !== '')
      .map(h => ({
        component: h.component.trim(),
        quantity: h.quantity || '1',
        description: h.description.trim(),
        buy_url: h.buy_url.trim()
      }));

    const { error } = await supabase.from('projects').insert([
      {
        title: title,
        slug: slug,
        description: finalOverview,
        software_description: softwareDescription,
        hardware_description: hardwareDescription,
        short_description: shortDesc,
        price: parseFloat(price) || 0,
        github_link: uploaded_code_url,
        video_url: finalVideoUrl || null,
        preview_video_url: finalPreviewVideoUrl || null,
        circuit_diagram_url: circuit_diagram_url,
        preview_images: uploaded_preview_urls,
        tags: tagsArray,
        hardware: cleanHardware,
        category: 'Uncategorized',
        difficulty: 'Beginner',
        ros_version: 'ROS Humble',
        thumbnail: '/placeholder.jpg',
        hero_image: '/placeholder.jpg'
      }
    ]);

    setIsSubmitting(false);

    if (error) {
      alert(`Database Error: ${error.message}`);
    } else {
      alert('Success! Your project has been uploaded to RoS Inventory.');
      setTitle('');
      setDescription('');
      setSoftwareDescription('');
      setHardwareDescription('');
      setVideoUrlInput('');
      setVideoFile(null);
      setPreviewVideoUrlInput('');
      setPreviewVideoFile(null);
      setPrice('0');
      setCodeFile(null);
      setCircuitFile(null);
      setPreviewImages([]);
    }
  };

  const handleModelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!title || !description || !price || !imageFile || !stlFile) {
        throw new Error("Please fill in all fields and select both files.");
      }

      const timestamp = Date.now();
      const imageFileName = `${timestamp}-${imageFile.name}`;
      const stlFileName = `${timestamp}-${stlFile.name}`;

      // 1. Upload Preview Image
      const { data: imageData, error: imageError } = await supabase.storage
        .from('model_images')
        .upload(imageFileName, imageFile);

      if (imageError) throw new Error(`Image Upload Error: ${imageError.message}`);

      const { data: publicUrlData } = supabase.storage
        .from('model_images')
        .getPublicUrl(imageFileName);

      // 2. Upload STL file
      const { data: stlData, error: stlError } = await supabase.storage
        .from('stl_files')
        .upload(stlFileName, stlFile);

      if (stlError) throw new Error(`STL Upload Error: ${stlError.message}`);

      // 3. Insert record
      const { error: dbError } = await supabase
        .from('stl_models')
        .insert([
          {
            title,
            description,
            price: parseInt(price, 10),
            image_url: publicUrlData.publicUrl,
            stl_file_path: stlFileName,
          }
        ]);

      if (dbError) throw new Error(`Database Error: ${dbError.message}`);

      alert('3D Model uploaded successfully!');
      setTitle('');
      setDescription('');
      setPrice('0');
      setImageFile(null);
      setStlFile(null);

    } catch (err: any) {
      console.error("Upload process failed:", err);
      alert(err.message || "An error occurred during upload.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle || !manualSummary) return alert("Please fill in manual title and summary");

    setIsSubmitting(true);
    const slug = manualTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const categoryLabels: Record<string, string> = {
      SETUP: 'SETUP',
      COMMANDS: 'USEFUL COMMANDS',
      HARDWARE: 'HARDWARE & EMBEDDED',
      TUTORIALS: 'TUTORIALS',
      TROUBLESHOOTING: 'TROUBLESHOOTING'
    };

    const sectionsData = await Promise.all(
      manualBlocks.map(async (block, index) => {
        let blockImageUrl: string | undefined = undefined;
        if (block.imageFile) {
          const fileExt = block.imageFile.name.split('.').pop();
          const fileName = `manual_step_${index + 1}_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
          const { error: uploadErr } = await supabase.storage.from('manual_images').upload(fileName, block.imageFile);
          if (!uploadErr) {
            const { data: urlData } = supabase.storage.from('manual_images').getPublicUrl(fileName);
            blockImageUrl = urlData.publicUrl;
          } else {
            const { error: fallbackErr } = await supabase.storage.from('diagrams').upload(fileName, block.imageFile);
            if (!fallbackErr) {
              const { data: fallbackUrlData } = supabase.storage.from('diagrams').getPublicUrl(fileName);
              blockImageUrl = fallbackUrlData.publicUrl;
            }
          }
        }

        return {
          title: block.title.trim() || `Execution Block #${index + 1}`,
          description: block.description.trim() || (index === 0 ? manualSummary : undefined),
          note: block.note.trim() || (index === 0 && manualNote.trim() ? manualNote.trim() : undefined),
          image_url: blockImageUrl,
          code: block.code.trim() || undefined,
          language: block.language || 'bash'
        };
      })
    );

    const { error } = await supabase.from('manuals').insert([
      {
        title: manualTitle,
        slug: slug,
        category: manualCategory,
        category_label: categoryLabels[manualCategory] || manualCategory,
        breadcrumbs: [manualCategory.toLowerCase(), `${slug}.md`],
        summary: manualSummary,
        sections: sectionsData
      }
    ]);

    setIsSubmitting(false);

    if (error) {
      alert(`Database Error: ${error.message}`);
    } else {
      alert('Success! Manual post published to RoS Inventory.');
      setManualTitle('');
      setManualSummary('');
      setManualNote('');
      setManualBlocks([
        {
          id: Date.now().toString(),
          title: 'Main Commands / Code Block',
          language: 'bash',
          code: '',
          description: '',
          note: '',
          imageFile: null
        }
      ]);
    }
  };

  const handleSimulationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simTitle.trim()) {
      return alert("Please enter the simulation project title.");
    }
    if (!simDescription.trim()) {
      return alert("Please enter a project overview / description.");
    }

    setIsSubmitting(true);
    try {
      const slug = simTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

      // 1. Upload Hero Image if provided
      let finalHeroImageUrl = '';
      if (simHeroImageFile) {
        const fileExt = simHeroImageFile.name.split('.').pop() || 'png';
        const fileName = `sim_hero_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: heroErr } = await supabase.storage.from('project_previews').upload(fileName, simHeroImageFile);
        if (!heroErr) {
          const { data: urlData } = supabase.storage.from('project_previews').getPublicUrl(fileName);
          finalHeroImageUrl = urlData.publicUrl;
        } else {
          // Fallback to model_images
          const { error: fallbackErr } = await supabase.storage.from('model_images').upload(fileName, simHeroImageFile);
          if (!fallbackErr) {
            const { data: urlData } = supabase.storage.from('model_images').getPublicUrl(fileName);
            finalHeroImageUrl = urlData.publicUrl;
          }
        }
      }

      // 2. Process and upload Step assets
      const processedSteps = [];
      for (let i = 0; i < simSteps.length; i++) {
        const step = simSteps[i];
        const stepImageUrls: string[] = [];

        // Upload step images
        for (const img of step.imageFiles) {
          const fileExt = img.name.split('.').pop() || 'png';
          const fileName = `sim_step_${i + 1}_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
          const { error: imgErr } = await supabase.storage.from('project_previews').upload(fileName, img);
          if (!imgErr) {
            const { data: urlData } = supabase.storage.from('project_previews').getPublicUrl(fileName);
            stepImageUrls.push(urlData.publicUrl);
          } else {
            const { error: fbErr } = await supabase.storage.from('model_images').upload(fileName, img);
            if (!fbErr) {
              const { data: urlData } = supabase.storage.from('model_images').getPublicUrl(fileName);
              stepImageUrls.push(urlData.publicUrl);
            }
          }
        }

        // Upload 3D model if attached (.stl, .glb, .gltf)
        let stepModelUrl: string | null = null;
        if (step.modelFile) {
          const cleanName = step.modelFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
          const fileName = `sim_model_${Date.now()}_${cleanName}`;
          const { error: modelErr } = await supabase.storage.from('project_code').upload(fileName, step.modelFile);
          if (!modelErr) {
            const { data: urlData } = supabase.storage.from('project_code').getPublicUrl(fileName);
            stepModelUrl = urlData.publicUrl;
          } else {
            const { error: fallbackErr } = await supabase.storage.from('project_previews').upload(fileName, step.modelFile);
            if (!fallbackErr) {
              const { data: urlData } = supabase.storage.from('project_previews').getPublicUrl(fileName);
              stepModelUrl = urlData.publicUrl;
            }
          }

          // Also automatically add model to 3D Models section (stl_models)
          if (step.addTo3DModels !== false) {
            try {
              const stlStoragePath = `${Date.now()}_${cleanName}`;
              // Upload to stl_files bucket for 3D store downloads
              await supabase.storage.from('stl_files').upload(stlStoragePath, step.modelFile);

              const modelTitle = step.title.trim() 
                ? `${simTitle.trim()} - ${step.title.trim()}` 
                : `${simTitle.trim()} - ${step.modelFile.name}`;

              const modelDesc = step.description.trim() 
                ? step.description.trim() 
                : `Interactive 3D model from simulation guide: ${simTitle.trim()}`;

              const modelPreview = stepImageUrls[0] || finalHeroImageUrl || '';

              await supabase.from('stl_models').insert([
                {
                  title: modelTitle,
                  description: modelDesc,
                  price: Math.max(0, parseInt(step.modelPrice || '0', 10)),
                  image_url: modelPreview,
                  stl_file_path: stlStoragePath,
                }
              ]);
            } catch (stlErr) {
              console.warn("Could not auto-insert into stl_models:", stlErr);
            }
          }
        }

        processedSteps.push({
          id: step.id || `step-${i + 1}`,
          step_number: i + 1,
          title: step.title.trim() || `Step ${i + 1}`,
          description: step.description.trim(),
          images: stepImageUrls,
          model_url: stepModelUrl,
          model_name: step.modelFile ? step.modelFile.name : null,
          model_format: step.modelFormat || 'stl',
          notes: step.notes.filter(n => n.label.trim() && n.value.trim())
        });
      }

      const finalPrice = Math.max(0, parseFloat(simPrice) || 0);

      const { error } = await supabase.from('simulations').insert([
        {
          title: simTitle.trim(),
          slug: slug,
          category: simCategory,
          author: simAuthor.trim() || 'samarthkatageri2004',
          description: simDescription.trim(),
          price: finalPrice,
          hero_image: finalHeroImageUrl,
          supplies: simSupplies.filter(s => s.trim().length > 0),
          steps: processedSteps,
          views_count: 0,
          likes_count: 0,
          status: 'published'
        }
      ]);

      if (error) {
        throw new Error(error.message);
      }

      alert("Success! Simulation & 3D Project Guide published.");
      setSimTitle('');
      setSimPrice('0');
      setSimDescription('');
      setSimHeroImageFile(null);
      setSimSupplies(['']);
      setSimSteps([
        {
          id: 'step-1',
          step_number: 1,
          title: '',
          description: '',
          imageFiles: [],
          modelFile: null,
          modelFormat: 'stl',
          notes: []
        }
      ]);
    } catch (err: any) {
      console.error(err);
      alert(`Upload Failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminHeaderLayout
      title="Upload Content"
      subtitle="Upload new ROS 2 projects, hardware architectures, code ZIPs, 3D STL models, manual guides, and digital twin simulations."
    >
      <div className="space-y-8">
        <div className="bg-[#0a0a0a] p-10 rounded-xl border border-white/10 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 border-b border-white/10 pb-6 gap-6">
            <h2 className="text-xl font-semibold text-white tracking-tight">Select Content Type</h2>
            <div className="flex flex-wrap bg-white/5 rounded-md p-1 border border-white/10 gap-1">
              <button 
                onClick={() => setUploadType('project')}
                className={`px-4 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer ${uploadType === 'project' ? 'bg-white text-black font-semibold' : 'text-gray-400 hover:text-white'}`}
              >
                <CircuitBoard className="w-4 h-4" />
                Project
              </button>
              <button 
                onClick={() => setUploadType('model')}
                className={`px-4 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer ${uploadType === 'model' ? 'bg-white text-black font-semibold' : 'text-gray-400 hover:text-white'}`}
              >
                <Box className="w-4 h-4" />
                3D Model
              </button>
              <button 
                onClick={() => setUploadType('manual')}
                className={`px-4 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer ${uploadType === 'manual' ? 'bg-white text-black font-semibold' : 'text-gray-400 hover:text-white'}`}
              >
                <BookOpen className="w-4 h-4" />
                Manual / Guide
              </button>
              <button 
                onClick={() => setUploadType('simulation')}
                className={`px-4 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer ${uploadType === 'simulation' ? 'bg-white text-black font-semibold' : 'text-gray-400 hover:text-white'}`}
              >
                <Play className="w-4 h-4" />
                Simulation
              </button>
            </div>
          </div>

        {uploadType === 'project' ? (
          <form onSubmit={handleProjectSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Project Title</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  placeholder="e.g. Nav2 Autonomous Rover"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Price (INR)</label>
                <input 
                  type="number" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  min="0"
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Custom Tags (Comma Separated)</label>
                <input 
                  type="text" 
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  placeholder="e.g. SLAM, LiDAR, Python, Autonomous"
                />
              </div>
            </div>

            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center space-x-3">
                <FileBox className="text-white w-5 h-5" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-white tracking-tight">Source Code (.zip)</h3>
              </div>
              <p className="text-sm text-gray-400">Upload the complete source code as a ZIP folder.</p>
              
              <div 
                className="border border-dashed border-white/20 rounded-md p-8 text-center hover:border-white transition-colors cursor-pointer group"
                onClick={() => codeFileRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={codeFileRef} 
                  className="hidden" 
                  accept=".zip,.rar,.tar,.gz"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setCodeFile(e.target.files[0]);
                    }
                  }}
                />
                {codeFile ? (
                  <div className="text-white flex flex-col items-center">
                    <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                    <p className="text-sm">{codeFile.name}</p>
                    <p className="text-xs text-gray-400 mt-1">Click to change file</p>
                  </div>
                ) : (
                  <>
                    <Plus className="w-6 h-6 text-gray-400 mx-auto mb-2 group-hover:text-white transition-colors" strokeWidth={1.5} />
                    <p className="text-sm text-gray-400 group-hover:text-white transition-colors">Click to upload .ZIP or drag & drop</p>
                  </>
                )}
              </div>
            </div>

            {/* Main Project Overview Text */}
            <div className="p-5 bg-white/5 border border-white/10 rounded-lg space-y-2">
              <div className="flex items-center space-x-2 text-white mb-1">
                <Lightbulb className="w-5 h-5 text-amber-400" />
                <label className="text-xs font-semibold tracking-wider uppercase text-white">PROJECT OVERVIEW</label>
              </div>
              <p className="text-xs text-gray-400">Main overview description of the project. This will be displayed in full under the "Project Overview" section on the project detail page.</p>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors resize-y text-sm"
                placeholder="e.g. VitaBot is an interactive health companion robot running on Raspberry Pi 3B+. Includes main application loop, ROS 2 nodes, and automated health monitoring routines..."
              ></textarea>
            </div>

            {/* Description Sections: Software & Hardware */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 p-5 bg-white/5 border border-white/10 rounded-lg">
                <div className="flex items-center space-x-2 text-white mb-1">
                  <Code2 className="w-5 h-5 text-white" />
                  <label className="text-xs font-semibold tracking-wider uppercase text-white">SOFTWARE Description</label>
                </div>
                <p className="text-xs text-gray-400">Specify ROS 2 nodes, packages, launch files, algorithms, and setup commands.</p>
                <textarea 
                  value={softwareDescription}
                  onChange={(e) => setSoftwareDescription(e.target.value)}
                  rows={5}
                  className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors resize-none text-sm"
                  placeholder="e.g. Navigation2 setup, SLAM toolbox configuration, custom ROS 2 lifecycle nodes..."
                ></textarea>
              </div>

              <div className="space-y-2 p-5 bg-white/5 border border-white/10 rounded-lg">
                <div className="flex items-center space-x-2 text-white mb-1">
                  <Cpu className="w-5 h-5 text-white" />
                  <label className="text-xs font-semibold tracking-wider uppercase text-white">HARDWARE Description</label>
                </div>
                <p className="text-xs text-gray-400">Specify compute unit, microcontrollers, sensors, actuators, and power requirements.</p>
                <textarea 
                  value={hardwareDescription}
                  onChange={(e) => setHardwareDescription(e.target.value)}
                  rows={5}
                  className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors resize-none text-sm"
                  placeholder="e.g. Jetson Nano 4GB, RPLidar A1, L298N motor driver, 12V 5Ah LiFePO4 battery..."
                ></textarea>
              </div>
            </div>

            {/* Required Hardware Components & Product Links */}
            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Cpu className="text-white w-5 h-5" strokeWidth={1.5} />
                  <div>
                    <h3 className="text-lg font-medium text-white tracking-tight">Hardware Parts & Store Links</h3>
                    <p className="text-xs text-gray-400">Add hardware component parts, quantities, descriptions, and direct product buy links.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addHardwareRow}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Part
                </button>
              </div>

              <div className="space-y-3">
                {hardwareList.map((item, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-black/40 border border-white/10 rounded-lg items-center">
                    <div className="md:col-span-4">
                      <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Component Name</label>
                      <input
                        type="text"
                        value={item.component}
                        onChange={(e) => updateHardwareRow(index, 'component', e.target.value)}
                        className="w-full bg-black/60 border border-white/20 rounded px-3 py-2 text-white text-xs focus:outline-none focus:border-white"
                        placeholder="e.g. RPLidar A1 360° LiDAR"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Qty</label>
                      <input
                        type="text"
                        value={item.quantity}
                        onChange={(e) => updateHardwareRow(index, 'quantity', e.target.value)}
                        className="w-full bg-black/60 border border-white/20 rounded px-3 py-2 text-white text-xs focus:outline-none focus:border-white"
                        placeholder="1"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Product / Buy Link (URL)</label>
                      <input
                        type="url"
                        value={item.buy_url}
                        onChange={(e) => updateHardwareRow(index, 'buy_url', e.target.value)}
                        className="w-full bg-black/60 border border-white/20 rounded px-3 py-2 text-white text-xs focus:outline-none focus:border-white"
                        placeholder="https://..."
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end pt-2 md:pt-0">
                      {hardwareList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeHardwareRow(index)}
                          className="text-gray-400 hover:text-red-400 p-1"
                          title="Remove Part"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Video Section (URL or File Upload) */}
            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center space-x-3">
                <Video className="text-purple-400 w-5 h-5" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-white tracking-tight">Project Video (Optional)</h3>
              </div>
              <p className="text-sm text-gray-400">Add a video link (YouTube, Vimeo, MP4) OR upload a video file for this project.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-400 tracking-wider uppercase block mb-1">Video Link (YouTube / Vimeo / MP4 URL)</label>
                  <input 
                    type="url" 
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or https://example.com/video.mp4"
                    className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-purple-400 transition-colors text-sm"
                  />
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500 uppercase tracking-wider">
                  <div className="h-px bg-white/10 flex-1"></div>
                  <span>OR Upload Video File</span>
                  <div className="h-px bg-white/10 flex-1"></div>
                </div>

                <div 
                  className="border border-dashed border-white/20 rounded-md p-6 text-center hover:border-purple-400 transition-colors cursor-pointer group"
                  onClick={() => videoFileRef.current?.click()}
                >
                  <input 
                    type="file" 
                    ref={videoFileRef} 
                    className="hidden" 
                    accept="video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setVideoFile(e.target.files[0]);
                      }
                    }}
                  />
                  {videoFile ? (
                    <div className="text-white flex flex-col items-center">
                      <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                      <p className="text-sm font-medium">{videoFile.name}</p>
                      <p className="text-xs text-gray-400 mt-1">Click to change video file</p>
                    </div>
                  ) : (
                    <>
                      <Film className="w-6 h-6 text-gray-400 mx-auto mb-2 group-hover:text-purple-400 transition-colors" strokeWidth={1.5} />
                      <p className="text-sm text-gray-400 group-hover:text-white transition-colors">Click to upload video file (.mp4, .webm)</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Preview Video Section */}
            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center space-x-3">
                <Film className="text-pink-400 w-5 h-5" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-white tracking-tight">Card Preview Video (Optional)</h3>
              </div>
              <p className="text-sm text-gray-400">Upload a short loopable preview video (.mp4) that plays when hovering over the project card.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-400 tracking-wider uppercase block mb-1">Preview Video Link (YouTube / Vimeo / MP4 URL)</label>
                  <input 
                    type="url" 
                    value={previewVideoUrlInput}
                    onChange={(e) => setPreviewVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or https://example.com/preview.mp4"
                    className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-pink-400 transition-colors text-sm"
                  />
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500 uppercase tracking-wider">
                  <div className="h-px bg-white/10 flex-1"></div>
                  <span>OR Upload Preview Video File</span>
                  <div className="h-px bg-white/10 flex-1"></div>
                </div>

                <div 
                  className="border border-dashed border-white/20 rounded-md p-6 text-center hover:border-pink-400 transition-colors cursor-pointer group"
                  onClick={() => previewVideoFileRef.current?.click()}
                >
                  <input 
                    type="file" 
                    ref={previewVideoFileRef} 
                    className="hidden" 
                    accept="video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setPreviewVideoFile(e.target.files[0]);
                      }
                    }}
                  />
                  {previewVideoFile ? (
                    <div className="text-white flex flex-col items-center">
                      <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                      <p className="text-sm font-medium">{previewVideoFile.name}</p>
                      <p className="text-xs text-gray-400 mt-1">Click to change preview video file</p>
                    </div>
                  ) : (
                    <>
                      <Video className="w-6 h-6 text-gray-400 mx-auto mb-2 group-hover:text-pink-400 transition-colors" strokeWidth={1.5} />
                      <p className="text-sm text-gray-400 group-hover:text-white transition-colors">Click to upload preview video (.mp4, .webm)</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Circuit Diagram Section */}
            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center space-x-3">
                <CircuitBoard className="text-white w-5 h-5" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-white tracking-tight">Circuit Diagrams</h3>
              </div>
              <p className="text-sm text-gray-400">Upload wiring or circuit diagrams for hardware integration.</p>
              
              <div 
                className="border border-dashed border-white/20 rounded-md p-8 text-center hover:border-white transition-colors cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setCircuitFile(e.target.files[0]);
                    }
                  }}
                />
                {circuitFile ? (
                  <div className="text-white flex flex-col items-center">
                    <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                    <p className="text-sm">{circuitFile.name}</p>
                    <p className="text-xs text-gray-400 mt-1">Click to change file</p>
                  </div>
                ) : (
                  <>
                    <Plus className="w-6 h-6 text-gray-400 mx-auto mb-2 group-hover:text-white transition-colors" strokeWidth={1.5} />
                    <p className="text-sm text-gray-400 group-hover:text-white transition-colors">Click to upload image or drag & drop</p>
                  </>
                )}
              </div>
            </div>

            {/* Preview Images Section */}
            <div className="p-6 bg-transparent border border-white/10 rounded-md space-y-4">
              <div className="flex items-center space-x-3">
                <ImageIcon className="text-white w-5 h-5" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-white tracking-tight">Preview Images</h3>
              </div>
              <p className="text-sm text-gray-400">Upload one or multiple preview images to display on the project card.</p>
              
              <div 
                className="border border-dashed border-white/20 rounded-md p-8 text-center hover:border-white transition-colors cursor-pointer group"
                onClick={() => previewImagesRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={previewImagesRef} 
                  className="hidden" 
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) {
                      setPreviewImages(Array.from(e.target.files));
                    }
                  }}
                />
                {previewImages.length > 0 ? (
                  <div className="text-white flex flex-col items-center">
                    <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                    <p className="text-sm">{previewImages.length} image(s) selected</p>
                    <p className="text-xs text-gray-400 mt-1">Click to reselect files</p>
                  </div>
                ) : (
                  <>
                    <Plus className="w-6 h-6 text-gray-400 mx-auto mb-2 group-hover:text-white transition-colors" strokeWidth={1.5} />
                    <p className="text-sm text-gray-400 group-hover:text-white transition-colors">Click to upload images or drag & drop</p>
                  </>
                )}
              </div>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-white hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-black rounded-md font-medium transition-colors flex justify-center items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : 'Publish Project'}
            </button>
          </form>
        ) : uploadType === 'model' ? (
          <form onSubmit={handleModelSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Model Title</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  placeholder="E.g., Articulated Dragon"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Price (INR)</label>
                <input 
                  type="number" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  min="0"
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Description</label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors resize-none"
                placeholder="Describe your 3D model..."
                required
              ></textarea>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Image Upload */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Preview Image</label>
                <div className="relative group h-full">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    required
                  />
                  <div className={`flex items-center gap-4 p-4 h-[72px] rounded-md border border-dashed transition-colors ${imageFile ? 'border-white/50 bg-white/5' : 'border-white/20 bg-transparent group-hover:border-white/40'}`}>
                    <div className="p-3 bg-white/5 rounded-md text-gray-400 group-hover:text-white transition-colors">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium text-white truncate">
                        {imageFile ? imageFile.name : "Select Preview Image"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">JPG, PNG (Max 5MB)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* STL Upload */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">3D File (.STL)</label>
                <div className="relative group h-full">
                  <input
                    type="file"
                    accept=".stl"
                    onChange={(e) => setStlFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    required
                  />
                  <div className={`flex items-center gap-4 p-4 h-[72px] rounded-md border border-dashed transition-colors ${stlFile ? 'border-white/50 bg-white/5' : 'border-white/20 bg-transparent group-hover:border-white/40'}`}>
                    <div className="p-3 bg-white/5 rounded-md text-gray-400 group-hover:text-white transition-colors">
                      <FileBox className="w-5 h-5" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium text-white truncate">
                        {stlFile ? stlFile.name : "Select .STL File"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">.STL only</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-white hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-black rounded-md font-medium transition-colors flex justify-center items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading Model...
                </>
              ) : 'Publish 3D Model'}
            </button>
          </form>
        ) : uploadType === 'manual' ? (
          <form onSubmit={handleManualSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Manual Title</label>
                <input 
                  type="text" 
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  placeholder="e.g. Ubuntu Setup for ROS 2"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Category</label>
                <select
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value as any)}
                  className="w-full bg-[#0a0a0a] border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                >
                  <option value="SETUP">SETUP</option>
                  <option value="COMMANDS">USEFUL COMMANDS</option>
                  <option value="HARDWARE">HARDWARE & EMBEDDED</option>
                  <option value="TUTORIALS">TUTORIALS</option>
                  <option value="TROUBLESHOOTING">TROUBLESHOOTING</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Manual Summary</label>
              <textarea 
                value={manualSummary}
                onChange={(e) => setManualSummary(e.target.value)}
                rows={3}
                className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors resize-none text-sm"
                placeholder="Brief summary of what this guide covers..."
                required
              ></textarea>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-400 tracking-wider uppercase">Important Note / Alert Banner (Optional)</label>
              <input 
                type="text" 
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                className="w-full bg-transparent border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white transition-colors text-sm"
                placeholder="e.g. Note: ROS 2 Jazzy requires Ubuntu 24.04 LTS."
              />
            </div>

            {/* Execution Blocks List */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-white tracking-tight">Execution Blocks / Steps</h3>
                  <p className="text-xs text-gray-400">Add commands, scripts, code snippets, notes, and diagrams step-by-step.</p>
                </div>
                <button
                  type="button"
                  onClick={addManualBlock}
                  className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 rounded-md text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Execution Block
                </button>
              </div>

              {manualBlocks.map((block, index) => (
                <div key={block.id} className="p-6 bg-white/5 border border-white/10 rounded-md space-y-4 relative group">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                      <Terminal className="w-4 h-4" /> Block #{index + 1}
                    </span>
                    {manualBlocks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeManualBlock(block.id)}
                        className="text-gray-400 hover:text-red-400 p-1 transition-colors flex items-center gap-1 text-xs"
                        title="Remove Execution Block"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-gray-400 uppercase">Section Title</label>
                      <input 
                        type="text" 
                        value={block.title}
                        onChange={(e) => updateManualBlock(block.id, 'title', e.target.value)}
                        className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-400"
                        placeholder="e.g. Installation Commands"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-gray-400 uppercase">Code Language</label>
                      <select 
                        value={block.language}
                        onChange={(e) => updateManualBlock(block.id, 'language', e.target.value)}
                        className="w-full bg-[#0a0a0a] border border-white/20 rounded-md px-4 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-400"
                      >
                        <option value="bash">bash / shell</option>
                        <option value="python">python</option>
                        <option value="cpp">c++</option>
                        <option value="ini">ini / config</option>
                        <option value="text">plain text</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-400 uppercase">Terminal Commands / Source Code</label>
                    <textarea 
                      value={block.code}
                      onChange={(e) => updateManualBlock(block.id, 'code', e.target.value)}
                      rows={5}
                      className="w-full bg-black/60 font-mono text-emerald-400 border border-white/20 rounded-md p-4 text-xs focus:outline-none focus:border-emerald-400 transition-colors"
                      placeholder="sudo apt update && sudo apt install -y ros-humble-desktop..."
                    ></textarea>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-400 uppercase">Step Note / Alert (Optional)</label>
                    <input 
                      type="text" 
                      value={block.note}
                      onChange={(e) => updateManualBlock(block.id, 'note', e.target.value)}
                      className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-400"
                      placeholder="e.g. Make sure to restart terminal session after sourcing setup.bash"
                    />
                  </div>

                  {/* Section Diagram / Image Upload */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-medium text-gray-400 uppercase">Section Diagram / Image (Optional)</label>
                    <label className="border border-dashed border-white/20 rounded-md p-5 text-center hover:border-emerald-400 transition-colors cursor-pointer group flex flex-col items-center justify-center">
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            updateManualBlock(block.id, 'imageFile', e.target.files[0]);
                          }
                        }}
                      />
                      {block.imageFile ? (
                        <div className="text-white flex flex-col items-center">
                          <CheckCircle2 className="w-5 h-5 text-green-500 mb-1" />
                          <p className="text-xs">{block.imageFile.name}</p>
                          <p className="text-[10px] text-gray-400 mt-1">Click to change image</p>
                        </div>
                      ) : (
                        <>
                          <ImageIcon className="w-5 h-5 text-gray-400 mb-1 group-hover:text-emerald-400 transition-colors" />
                          <p className="text-xs text-gray-400 group-hover:text-white transition-colors">Click to upload diagram/image for step #{index + 1} (Optional)</p>
                        </>
                      )}
                    </label>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addManualBlock}
                className="w-full py-3 bg-white/5 border border-dashed border-white/20 hover:border-emerald-400 hover:text-emerald-400 text-gray-400 rounded-md font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Execution Block #{manualBlocks.length + 1}
              </button>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-white hover:bg-gray-200 disabled:opacity-50 text-black rounded-md font-semibold transition-colors flex justify-center items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Publishing Manual...
                </>
              ) : 'Publish Manual Guide'}
            </button>
          </form>
        ) : uploadType === 'simulation' ? (
          <form onSubmit={handleSimulationSubmit} className="space-y-10">
            {/* Header info */}
            <div className="border-b border-white/10 pb-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white tracking-tight">Project Overview</h3>
                <p className="text-xs text-gray-400 mt-0.5">Title, author, category, and main CAD showcase render.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Project / Simulation Title *</label>
                  <input 
                    type="text" 
                    required
                    value={simTitle}
                    onChange={(e) => setSimTitle(e.target.value)}
                    className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white text-sm"
                    placeholder="e.g. 6-DOF Robotic Arm Designed in Fusion 360"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Category</label>
                  <select
                    value={simCategory}
                    onChange={(e) => setSimCategory(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white text-sm"
                  >
                    <option value="3D Design">3D Design & CAD</option>
                    <option value="Robotics">Robotics & Simulation</option>
                    <option value="Automation">Automation & Kinematics</option>
                    <option value="Gazebo & Digital Twin">Gazebo & Digital Twin</option>
                    <option value="3D Printing">3D Printing & Fabrication</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Author Name</label>
                  <input 
                    type="text" 
                    value={simAuthor}
                    onChange={(e) => setSimAuthor(e.target.value)}
                    className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white text-sm font-mono"
                    placeholder="e.g. samarthkatageri2004"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Access Price (₹ INR)</span>
                    <span className="text-[10px] text-emerald-400 font-normal">0 = Free public access</span>
                  </label>
                  <input 
                    type="number" 
                    min="0"
                    value={simPrice}
                    onChange={(e) => setSimPrice(e.target.value)}
                    className="w-full bg-black/50 border border-white/20 rounded-md px-4 py-3 text-white focus:outline-none focus:border-white text-sm font-mono"
                    placeholder="0 for Free, or ₹ amount (e.g. 299)"
                  />
                </div>

                {/* Main Hero Showcase Image */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Main CAD Showcase Image</label>
                  <label className="border border-dashed border-white/20 rounded-md p-3 text-center hover:border-white/50 transition-colors cursor-pointer group flex items-center justify-center gap-3">
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSimHeroImageFile(e.target.files[0]);
                        }
                      }}
                    />
                    {simHeroImageFile ? (
                      <div className="text-white flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs truncate max-w-xs">{simHeroImageFile.name}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-gray-400 group-hover:text-white transition-colors">
                        <ImageIcon className="w-4 h-4" />
                        <span className="text-xs">Upload Hero CAD Render / Screenshot</span>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Introduction / Overview Description */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Introduction & Overview Text *</label>
                <textarea 
                  rows={4} 
                  required
                  value={simDescription}
                  onChange={(e) => setSimDescription(e.target.value)}
                  className="w-full bg-black/50 border border-white/20 rounded-md p-4 text-white focus:outline-none focus:border-white text-sm leading-relaxed"
                  placeholder="This project shows the complete design of a 6-DOF robotic arm created in Fusion 360. The arm is designed to be modular, easy to assemble, and suitable for 3D printing..."
                />
              </div>
            </div>

            {/* Supplies / Prerequisites Section */}
            <div className="border-b border-white/10 pb-8 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white tracking-tight">Supplies & Prerequisites</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Software, hardware, tools, and filament needed for this project.</p>
                </div>
                <button
                  type="button"
                  onClick={addSupplyItem}
                  className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Supply</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {simSupplies.map((supply, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="text-gray-500 text-xs w-6 shrink-0 text-center font-mono">•</span>
                    <input 
                      type="text"
                      value={supply}
                      onChange={(e) => updateSupplyItem(index, e.target.value)}
                      placeholder="e.g. Autodesk Fusion 360 (Design & Assembly)"
                      className="grow bg-black/50 border border-white/20 rounded-md px-3.5 py-2 text-white text-xs focus:outline-none focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeSupplyItem(index)}
                      className="text-gray-500 hover:text-red-400 p-2 transition-colors cursor-pointer"
                      title="Remove Supply"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Step-by-Step Builder */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white tracking-tight">Project Steps & Interactive 3D Models</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Add sequenced steps with images, descriptions, technical parameters, and interactive 3D STL files.</p>
                </div>
                <button
                  type="button"
                  onClick={addSimStep}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Step #{simSteps.length + 1}</span>
                </button>
              </div>

              <div className="space-y-6">
                {simSteps.map((step, index) => (
                  <div 
                    key={step.id} 
                    className="p-6 bg-white/5 border border-white/10 rounded-xl space-y-5 relative"
                  >
                    {/* Step Card Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-mono font-bold text-xs">
                          Step {index + 1}
                        </span>
                        <input 
                          type="text"
                          value={step.title}
                          onChange={(e) => updateSimStep(step.id, 'title', e.target.value)}
                          placeholder="Step Title (e.g. Design Overview, STL Files and Export)"
                          className="bg-transparent border-b border-white/20 text-white font-semibold text-sm focus:outline-none focus:border-white px-1 py-0.5 w-64 sm:w-96"
                        />
                      </div>

                      {/* Move Up/Down & Delete */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSimStep(index, 'up')}
                          disabled={index === 0}
                          className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition-colors cursor-pointer"
                          title="Move Step Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSimStep(index, 'down')}
                          disabled={index === simSteps.length - 1}
                          className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition-colors cursor-pointer"
                          title="Move Step Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {simSteps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSimStep(step.id)}
                            className="p-1.5 text-gray-400 hover:text-red-400 transition-colors cursor-pointer ml-1"
                            title="Delete Step"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Step Description */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Step Description</label>
                      <textarea 
                        rows={3}
                        value={step.description}
                        onChange={(e) => updateSimStep(step.id, 'description', e.target.value)}
                        placeholder="Detailed instructions or explanation for this step..."
                        className="w-full bg-black/50 border border-white/20 rounded-md p-3 text-white text-xs leading-relaxed focus:outline-none focus:border-white"
                      />
                    </div>

                    {/* Step Media: Images & 3D Model Attachment */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Step Images */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Step Screenshots / CAD Images</span>
                          <span className="text-[10px] text-gray-500">Multiple files supported</span>
                        </label>
                        <label className="border border-dashed border-white/20 rounded-md p-4 text-center hover:border-white/40 transition-colors cursor-pointer group flex flex-col items-center justify-center">
                          <input 
                            type="file"
                            multiple
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files) {
                                const newFiles = Array.from(e.target.files);
                                updateSimStep(step.id, 'imageFiles', [...step.imageFiles, ...newFiles]);
                              }
                            }}
                          />
                          <ImageIcon className="w-5 h-5 text-gray-400 mb-1 group-hover:text-white" />
                          <p className="text-xs text-gray-400 group-hover:text-white">
                            {step.imageFiles.length > 0 
                              ? `${step.imageFiles.length} Image(s) Attached (Click to add more)` 
                              : 'Upload CAD screenshots / diagrams'}
                          </p>
                        </label>
                      </div>

                      {/* Interactive 3D Model Attachment (.STL, .GLB, .GLTF) */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-blue-400">
                            <Box className="w-3.5 h-3.5" />
                            <span>Interactive 3D Model File (.STL / .GLB)</span>
                          </span>
                          <span className="text-[10px] text-gray-500">Renders live 3D viewer</span>
                        </label>
                        <label className="border border-dashed border-blue-500/30 bg-blue-500/5 rounded-md p-4 text-center hover:border-blue-400 transition-colors cursor-pointer group flex flex-col items-center justify-center">
                          <input 
                            type="file"
                            accept=".stl,.glb,.gltf"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                const format = file.name.endsWith('.glb') ? 'glb' : file.name.endsWith('.gltf') ? 'gltf' : 'stl';
                                updateSimStep(step.id, 'modelFile', file);
                                updateSimStep(step.id, 'modelFormat', format);
                              }
                            }}
                          />
                          {step.modelFile ? (
                            <div className="flex items-center gap-2 text-white">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span className="text-xs font-mono font-medium truncate max-w-xs">{step.modelFile.name}</span>
                            </div>
                          ) : (
                            <>
                              <Box className="w-5 h-5 text-blue-400 mb-1 group-hover:scale-110 transition-transform" />
                              <p className="text-xs text-blue-300 group-hover:text-white">Attach .STL or .GLB for this step</p>
                            </>
                          )}
                        </label>

                        {/* 3D Section Auto-Sync Config */}
                        {step.modelFile && (
                          <div className="mt-2 p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white">
                              <input 
                                type="checkbox"
                                checked={step.addTo3DModels !== false}
                                onChange={(e) => updateSimStep(step.id, 'addTo3DModels', e.target.checked)}
                                className="rounded accent-blue-500 cursor-pointer w-3.5 h-3.5"
                              />
                              <span className="text-[11px] font-semibold text-emerald-400">
                                ✓ Also list this in 3D Models Store
                              </span>
                            </label>
                            {step.addTo3DModels !== false && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-gray-400">3D Store Price:</span>
                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-gray-400">₹</span>
                                  <input 
                                    type="number"
                                    min="0"
                                    value={step.modelPrice || '0'}
                                    onChange={(e) => updateSimStep(step.id, 'modelPrice', e.target.value)}
                                    placeholder="0"
                                    className="w-16 bg-black border border-white/20 rounded px-2 py-1 text-white text-xs font-mono"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Step Notes & Specifications (e.g. 3D printing settings, joints) */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                          Technical Specs / Printing Notes (Optional)
                        </label>
                        <button
                          type="button"
                          onClick={() => addSimStepNote(step.id)}
                          className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Spec / Setting</span>
                        </button>
                      </div>

                      {step.notes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {step.notes.map((note, nIdx) => (
                            <div key={nIdx} className="flex items-center gap-2">
                              <input 
                                type="text"
                                placeholder="Label (e.g. Material)"
                                value={note.label}
                                onChange={(e) => updateSimStepNote(step.id, nIdx, 'label', e.target.value)}
                                className="w-1/3 bg-black/50 border border-white/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none"
                              />
                              <input 
                                type="text"
                                placeholder="Value (e.g. PLA, 0.2 mm)"
                                value={note.value}
                                onChange={(e) => updateSimStepNote(step.id, nIdx, 'value', e.target.value)}
                                className="grow bg-black/50 border border-white/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => removeSimStepNote(step.id, nIdx)}
                                className="text-gray-500 hover:text-red-400 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Step Button */}
              <button
                type="button"
                onClick={addSimStep}
                className="w-full py-3 bg-white/5 border border-dashed border-white/20 hover:border-blue-400 hover:text-blue-400 text-gray-400 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Step #{simSteps.length + 1}</span>
              </button>
            </div>

            {/* Submit Button */}
            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-white hover:bg-gray-200 disabled:opacity-50 text-black rounded-xl font-bold transition-colors flex justify-center items-center gap-2 cursor-pointer shadow-lg text-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Publishing Simulation & 3D Project Guide...
                </>
              ) : 'Publish Simulation & 3D Project Guide'}
            </button>
          </form>
        ) : null}
      </div>

      <div className="max-w-4xl mx-auto mt-12 bg-[#0a0a0a] p-10 rounded-xl border border-white/10 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-white/10 pb-6">
          <div className="flex items-center space-x-4">
            <Mail className="text-white w-6 h-6" strokeWidth={1.5} />
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Contact Messages & Inquiries
            </h2>
          </div>
          <Link
            href="/admin/inbox"
            className="text-xs font-semibold text-[#84cc16] hover:underline flex items-center gap-1.5 shrink-0"
          >
            <span>Open Dedicated Inbox</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
        
        {loadingIdeas ? (
          <p className="text-sm text-gray-400">Loading messages...</p>
        ) : ideas.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No contact messages received yet.</p>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {ideas.map((idea) => (
              <div key={idea.id} className={`border border-white/10 rounded-md p-6 relative transition-all ${idea.is_done ? 'opacity-50' : 'bg-transparent'}`}>
                <div className="flex justify-between items-start gap-4">
                  <p className={`text-base pr-8 flex-1 ${idea.is_done ? 'text-gray-500 line-through' : 'text-gray-200'}`}>{idea.idea}</p>
                  
                  <div className="flex flex-col items-end gap-3 shrink-0">
                    <span className="text-xs text-gray-500">
                      {new Date(idea.created_at).toLocaleDateString()}
                    </span>
                    {!idea.is_done ? (
                      <button 
                        onClick={() => markAsDone(idea.id)}
                        className="p-2 rounded-full border border-white/10 hover:bg-white hover:text-black text-gray-400 transition-colors cursor-pointer"
                        title="Mark as done"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    ) : (
                      <div className="text-gray-500 flex items-center gap-1 text-xs font-medium mt-1">
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} /> Done
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </AdminHeaderLayout>
  );
}
