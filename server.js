require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    : null;

app.get("/health", (req, res) => {
    res.json({
        success: true,
        app: "CHID ELECTRONICS SOLVER",
        aiConfigured: Boolean(ai)
    });
});

app.post("/api/solve", async (req, res) => {
    try {
        if (!ai) {
            return res.status(503).json({
                success: false,
                error: "AI is not configured."
            });
        }

        const question = String(req.body.question || "").trim();

        if (!question || question.length > 5000) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid question."
            });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `You are CHID Electronics Solver. Explain electronics questions accurately, step by step, with formulas and units. If information is insufficient, ask for clarification.\nQuestion: ${question}`
        });

        res.json({
            success: true,
            answer: response.text || "No answer generated."
        });

    } catch (error) {
        console.error("Gemini error:", error.message);
        res.status(500).json({
            success: false,
            error: "AI request failed. Please try again."
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`CHID Electronics Backend running on port ${PORT}`);
});

