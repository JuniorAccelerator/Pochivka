import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { recordingId, videoUrl } = await request.json();

    // Call n8n webhook to delete video from Cloudflare storage
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_DELETE_URL;

    if (n8nWebhookUrl) {
      await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recording_id: recordingId,
          video_url: videoUrl,
          action: 'delete',
        }),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Delete webhook triggered successfully',
    });
  } catch (error) {
    console.error('Error in delete webhook:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to trigger delete webhook' },
      { status: 500 }
    );
  }
}
