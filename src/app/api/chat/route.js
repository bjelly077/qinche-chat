import { buildSystemPrompt } from "@/lib/prompt";

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_BASE_URL = "https://api.deepseek.com";

export async function POST(request) {
  try {
    const { messages } = await request.json();

    if (!DEEPSEEK_API_KEY) {
      return Response.json(
        { error: "API Key 未配置，请在 .env.local 中设置 DEEPSEEK_API_KEY" },
        { status: 500 }
      );
    }

    // 构建 System Prompt（含当前时间）
    const systemPrompt = buildSystemPrompt();

    // 拼接完整消息列表
    const fullMessages = [
      { role: "system", content: systemPrompt },
      ...messages.slice(-30), // 最多保留最近 30 条历史
    ];

    const response = await fetch(`${DEEPSEEK_BASE_URL}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: fullMessages,
        temperature: 0.9,
        max_tokens: 300,
        top_p: 0.95,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("DeepSeek API error:", err);
      return Response.json(
        { error: "AI 服务暂时不可用，请稍后重试" },
        { status: 500 }
      );
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "";

    return Response.json({ reply });
  } catch (error) {
    console.error("Chat API error:", error);
    return Response.json(
      { error: "出错了，请稍后重试" },
      { status: 500 }
    );
  }
}
