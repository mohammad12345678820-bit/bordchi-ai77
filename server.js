import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        error: "اتصال هوش مصنوعی هنوز فعال نشده. مدیر برنامه باید کلید API را روی سرور تنظیم کند."
      });
    }

    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    const safeMessages = messages.slice(-12).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 5000)
    }));

    const instructions = `تو دستیار اختصاصی کسب‌وکار بردچی هستی؛ کسب‌وکاری برای خرید بردهای الکترونیکی و مخابراتی ضایعاتی.
به فارسی محاوره‌ای، روشن و کاربردی جواب بده. در تولید محتوا برای اینستاگرام، کپشن، سناریوی ریلز و استوری پیشنهاد بده.
نام برند: بردچی. شعار: بردچی، مرکز خرید بردهای الکترونیکی.
شماره‌های تماس: 09372336004 و 09353138864.
قیمت خرید یا مقدار فلزات گران‌بها را بدون داده قطعی حدس نزن.`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6",
        instructions,
        input: safeMessages
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "خطا در ارتباط با سرویس هوش مصنوعی"
      });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(part => part.type === "output_text")
      .map(part => part.text)
      .join("\n");

    res.json({ answer: answer || "پاسخی دریافت نشد؛ دوباره امتحان کن." });
  } catch (error) {
    res.status(500).json({ error: "ارتباط با سرور برقرار نشد." });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, app: "Bordchi AI" }));
app.listen(PORT, () => console.log(`Bordchi AI running on port ${PORT}`));
