import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const report = await request.json();
    // In production, you should log this to a monitoring service
    console.error('CSP Violation:', report);
    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('Error processing CSP report:', error);
    return NextResponse.json(
      { error: 'Error processing report' },
      { status: 400 }
    );
  }
}
