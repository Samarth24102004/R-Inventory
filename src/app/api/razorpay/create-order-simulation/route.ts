import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

const razorpay = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID as string,
  key_secret: process.env.RAZORPAY_KEY_SECRET as string,
});

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: Missing or invalid Authorization header' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: authHeader } },
      }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      console.error('Create Order Auth Error:', authError);
      return NextResponse.json({ error: `Unauthorized: ${authError?.message || 'No user found'}` }, { status: 401 });
    }

    const { simulationId } = await req.json();
    if (!simulationId) {
      return NextResponse.json({ error: 'Simulation ID is required' }, { status: 400 });
    }

    // Fetch the simulation to get the price
    const { data: simulation, error: simError } = await supabase
      .from('simulations')
      .select('id, title, price')
      .eq('id', simulationId)
      .single();

    if (simError || !simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    const price = Number(simulation.price || 0);
    if (price <= 0) {
      return NextResponse.json({ error: 'Simulation is free, no payment required' }, { status: 400 });
    }

    const amountInPaise = Math.round(price * 100);

    const orderOptions = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_sim_${Math.random().toString(36).substring(7)}`,
      notes: {
        userId: user.id,
        simulationId: simulation.id,
        type: 'simulation'
      }
    };

    const order = await razorpay.orders.create(orderOptions);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });

  } catch (error: any) {
    console.error('Razorpay Create Order Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create Razorpay order' }, { status: 500 });
  }
}
