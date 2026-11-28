import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: Missing token' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];

    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // 1. Fetch all simulations
    const { data: simulations, error: simError } = await adminSupabase
      .from('simulations')
      .select('*');

    if (simError) {
      return NextResponse.json({ error: simError.message }, { status: 500 });
    }

    // 2. Fetch existing models
    const { data: existingModels, error: modelError } = await adminSupabase
      .from('stl_models')
      .select('id, title, stl_file_path');

    if (modelError) {
      return NextResponse.json({ error: modelError.message }, { status: 500 });
    }

    let syncedCount = 0;
    const addedModels = [];

    for (const sim of simulations || []) {
      const steps = sim.steps || [];
      for (const step of steps) {
        if (!step.model_url) continue;

        const urlParts = step.model_url.split('/');
        const fileName = urlParts[urlParts.length - 1];

        const modelTitle = step.title && step.title.trim() && step.title.toLowerCase() !== '3d model'
          ? `${sim.title} - ${step.title}`
          : `${sim.title} 3D Model`;

        const alreadyExists = existingModels?.some(m => m.stl_file_path === fileName);
        if (alreadyExists) continue;

        // Copy file to stl_files bucket
        try {
          let sourceBucket = 'project_code';
          if (step.model_url.includes('project_previews')) sourceBucket = 'project_previews';

          const { data: fileBlob } = await adminSupabase.storage
            .from(sourceBucket)
            .download(fileName);

          if (fileBlob) {
            await adminSupabase.storage
              .from('stl_files')
              .upload(fileName, fileBlob, { upsert: true });
          }
        } catch (copyErr) {
          console.warn("Storage copy notice:", copyErr);
        }

        const previewImg = (step.images && step.images[0]) || sim.hero_image || '';

        const { data: inserted, error: insErr } = await adminSupabase
          .from('stl_models')
          .insert([
            {
              title: modelTitle,
              description: step.description || `Interactive 3D model from simulation guide: ${sim.title}`,
              price: 0,
              image_url: previewImg,
              stl_file_path: fileName
            }
          ])
          .select();

        if (!insErr && inserted && inserted.length > 0) {
          syncedCount++;
          addedModels.push(inserted[0]);
          existingModels?.push(inserted[0]);
        }
      }
    }

    return NextResponse.json({
      success: true,
      syncedCount,
      addedModels
    });

  } catch (err: any) {
    console.error("Sync error:", err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
