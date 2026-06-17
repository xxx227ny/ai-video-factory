import { NextRequest, NextResponse } from "next/server";
import { checkQuota, consumeQuota } from "@/lib/quota";

const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || "admin123";
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || "";
const DEEPSEEK_BASE = "https://api.deepseek.com/v1";

const SYSTEM_PROMPT = [
  "你是一个专业的短视频创意策划师。根据用户提供的主题，生成以下6项内容，以JSON格式返回：",
  "",
  "1. imagePrompt（画面描述词）：描述视频画面的详细场景，适合用AI视频生成的描述",
  "2. klingPrompt（可灵提示词）：适合可灵AI等视频生成工具的提示词",
  "3. cameraLanguage（镜头语言）：镜头运用和拍摄手法描述",
  "4. cameraMovement（运镜方式）：具体的摄影机运动方式",
  "5. narration（旁白文案）：视频旁白文字，口语化、有感染力",
  "6. douyinTitle（抖音标题）：吸引人的抖音短视频标题",
  "",
  '请直接返回JSON，不要包含markdown代码块标记，格式：',
  '{',
  '  "imagePrompt": "..."',
  '  "klingPrompt": "..."',
  '  "cameraLanguage": "..."',
  '  "cameraMovement": "..."',
  '  "narration": "..."',
  '  "douyinTitle": "..."',
  '}',
].join("\n");

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  try {
    const body = await request.json();

    // Password-only request (unlock)
    if (body.password && !body.topic) {
      if (body.password !== ACCESS_PASSWORD) {
        return NextResponse.json({ success: false, error: "密码错误" }, { status: 401 });
      }
      return NextResponse.json({ success: true });
    }

    // Generation request
    const { topic, password } = body;

    if (!password || password !== ACCESS_PASSWORD) {
      return NextResponse.json({ success: false, error: "密码错误" }, { status: 401 });
    }

    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return NextResponse.json({ success: false, error: "请输入视频主题" }, { status: 400 });
    }

    // Check quota
    const quota = checkQuota(ip);
    if (quota.remaining <= 0) {
      return NextResponse.json(
        { success: false, error: "今日生成次数已达上限（" + quota.limit + "次），请明天再试" },
        { status: 429 }
      );
    }

    // Call DeepSeek API
    if (!DEEPSEEK_API_KEY) {
      // Demo mode: return mock data so the app is testable without API key
      const mockResult = generateMockResult(topic);
      consumeQuota(ip);
      return NextResponse.json({ success: true, data: mockResult });
    }

    const res = await fetch(DEEPSEEK_BASE + "/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + DEEPSEEK_API_KEY,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: "主题：" + topic + "\n\n请为我生成短视频创意内容。" },
        ],
        temperature: 0.8,
        max_tokens: 2048,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("DeepSeek API error:", res.status, errText);
      return NextResponse.json(
        { success: false, error: "AI 服务请求失败（" + res.status + "）" },
        { status: 502 }
      );
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Parse JSON from the response
    let parsed: Record<string, string>;
    try {
      // Strip potential markdown code block fences
      const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse DeepSeek response:", content);
      return NextResponse.json(
        { success: false, error: "AI 返回数据格式异常" },
        { status: 502 }
      );
    }

    const result = {
      imagePrompt: parsed.imagePrompt || "",
      klingPrompt: parsed.klingPrompt || "",
      cameraLanguage: parsed.cameraLanguage || "",
      cameraMovement: parsed.cameraMovement || "",
      narration: parsed.narration || "",
      douyinTitle: parsed.douyinTitle || "",
    };

    // Consume quota
    consumeQuota(ip);

    return NextResponse.json({ success: true, data: result });
  } catch (e) {
    console.error("Generate error:", e);
    return NextResponse.json(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
}

// Mock result for demo without API key
function generateMockResult(topic: string) {
  return {
    imagePrompt: topic + "，阳光明媚，画面色彩鲜明，细节丰富。",
    klingPrompt: "Cinematic shot of " + topic + ", vibrant colors, highly detailed, smooth motion.",
    cameraLanguage: "开场全景交代环境，中景捕捉动作，特写展现细节。节奏明快，切换自然。",
    cameraMovement: "开场缓慢推进，中段跟拍，后期快速摇摄切换。画面流畅稳定。",
    narration: "在这里，每一天都是新的开始。" + topic + "，让我们感受生活的美好。",
    douyinTitle: topic + " 🎬 看完想马上出发 ✨",
  };
}
