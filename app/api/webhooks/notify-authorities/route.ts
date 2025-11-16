import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { recording } = await request.json();

    // Call n8n webhook to send Telegram notification
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_NOTIFY_URL;

    if (n8nWebhookUrl) {
      await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recording_id: recording.id,
          location_id: recording.location_id,
          video_url: recording.video_url,
          ai_summary: recording.ai_summary,
          severity_rating: recording.severity_rating,
          timestamp: recording.timestamp,
          action: 'notify_authorities',
          message: `🚨 ВАЖНО: Открит е проблем!\n\n${recording.ai_summary}\n\nВремето: ${new Date(recording.timestamp).toLocaleString('bg-BG')}\nСериозност: ${recording.severity_rating || 'N/A'}/10`,
        }),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Notification webhook triggered successfully',
    });
  } catch (error) {
    console.error('Error in notify webhook:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to trigger notification webhook' },
      { status: 500 }
    );
  }
}
