import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const modelId = searchParams.get('modelId');

    if (!modelId) {
      return NextResponse.json({ error: 'Missing modelId parameter' }, { status: 400 });
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY not configured' }, { status: 500 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    );

    // Fetch model details
    const { data: model, error: modelError } = await supabaseAdmin
      .from('stl_models')
      .select('id, title, stl_file_path, price')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    if (!model.stl_file_path) {
      return NextResponse.json({ error: 'Model has no 3D file associated' }, { status: 400 });
    }

    // Generate signed URL valid for 3600 seconds (1 hour) for free 3D viewing in browser
    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from('stl_files')
      .createSignedUrl(model.stl_file_path, 3600);

    if (signedError || !signedData?.signedUrl) {
      console.error('Error generating 3D view signed URL:', signedError);
      return NextResponse.json({ error: 'Could not generate 3D preview link' }, { status: 500 });
    }

    return NextResponse.json({
      modelId: model.id,
      title: model.title,
      price: model.price,
      viewUrl: signedData.signedUrl
    });

  } catch (err: any) {
    console.error('Error in view-stl route:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
