import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { problem, object } = await request.json();

    // Call n8n webhook to report problem
    const webhookId = '01d71481-02b4-4090-877c-8bea1d3d50fc';
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_PROBLEM_URL ||
                          `https://your-n8n-instance.com/webhook/${webhookId}`;

    if (n8nWebhookUrl) {
      await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          webhook_id: webhookId,
          problem_id: problem.id,
          problem_name: problem.name,
          object_id: problem.object_id,
          object_name: object?.name,
          object_address: object?.address,
          video_url: problem.video_url,
          description: problem.description,
          problem_percent: problem.problem_percent,
          datetime: problem.datetime,
          status: problem.status,
          created_at: problem.created_at,
          updated_at: problem.updated_at,
          timestamp: new Date().toISOString(),
          action: 'problem_confirmed',
          message: `🚨 ПОТВЪРДЕН ПРОБЛЕМ!\n\nОбект: ${object?.name || 'N/A'}\nАдрес: ${object?.address || 'N/A'}\n\n${problem.description || 'Няма описание'}\n\nВремето: ${new Date(problem.datetime).toLocaleString('bg-BG')}\nВероятност: ${problem.problem_percent || 'N/A'}%`,
        }),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Problem webhook triggered successfully',
      webhook_id: webhookId,
    });
  } catch (error) {
    console.error('Error in problem webhook:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to trigger problem webhook' },
      { status: 500 }
    );
  }
}
