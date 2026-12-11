
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = "gemini-3.5-flash-lite";

app.use(cors());
app.use(express.json({ limit: "12mb" }));

const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    : null;

// HEALTH CHECK
app.get("/health", (req, res) => {
    res.json({
        success: true,
        app: "CHID ELECTRONICS SOLVER",
        aiConfigured: Boolean(ai),
        imageRecognition: Boolean(ai)
    });
});

// TEXT AI SOLVER
app.post("/api/solve", async (req, res) => {
    try {
        if (!ai) {
            return res.status(503).json({
                success: false,
                error: "AI is not configured on the server."
            });
        }

        const question = String(req.body.question || "").trim();

        if (!question || question.length > 5000) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid question (maximum 5000 characters)."
            });
        }

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: `You are CHID Electronics Solver, an expert electronics tutor.
Explain electronics questions accurately and step by step.
Use correct formulas and units.
If information is insufficient, ask for clarification.
Question: ${question}`
        });

        res.json({
            success: true,
            answer: response.text || "No response generated."
        });

    } catch (error) {
        console.error("GEMINI SOLVE ERROR:", error);

        res.status(500).json({
            success: false,
            error: "AI request failed. Please try again."
        });
    }
});

// CAMERA IMAGE RECOGNITION
app.post("/api/scan", async (req, res) => {
    try {
        if (!ai) {
            return res.status(503).json({
                success: false,
                error: "AI is not configured on the server."
            });
        }

        const imageBase64 = String(req.body.imageBase64 || "");
        const mimeType = String(req.body.mimeType || "").toLowerCase();

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!imageBase64 || !allowedTypes.includes(mimeType)) {
            return res.status(400).json({
                success: false,
                error: "Provide a valid JPEG, PNG, or WebP image."
            });
        }

        const cleanImage = imageBase64.replace(
            /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
            ""
        );

        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanImage)) {
            return res.status(400).json({
                success: false,
                error: "Invalid Base64 image."
            });
        }

        const imageBuffer = Buffer.from(cleanImage, "base64");

        if (
            imageBuffer.length === 0 ||
            imageBuffer.length > 7 * 1024 * 1024
        ) {
            return res.status(400).json({
                success: false,
                error: "Image must be smaller than 7 MB."
            });
        }

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: [
                {
                    text: `You are CHID Electronics Solver, an expert electronics component identification assistant.

Analyze the attached photograph.

Identify:
1. Component name and type.
2. Visible markings and part numbers.
3. Probable electrical value and unit.
4. Component function.
5. Pinout and polarity, only if clearly identifiable.
6. Confidence level: High, Medium, or Low.
7. Details that cannot be confirmed.

For resistors, inspect color bands and calculate the likely resistance and tolerance.
For capacitors, read capacitance and voltage markings only when visible.
For semiconductors, use visible part numbers.

Never invent unreadable markings, ratings, or pinouts.
If the image is unclear, request a clearer photograph.
Do not claim that the component has been electrically tested.
Remind the user to disconnect power before handling components.

Format the result with clear headings and explanations.`
                },
                {
                    inlineData: {
                        mimeType: mimeType,
                        data: imageBuffer.toString("base64")
                    }
                }
            ]
        });

        res.json({
            success: true,
            result: response.text || "No recognition result generated."
        });

    } catch (error) {
        console.error("GEMINI IMAGE SCAN ERROR:", error);

        res.status(500).json({
            success: false,
            error: "Image recognition failed. Please try again."
        });
    }
});

// START SERVER
app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `CHID Electronics Backend running on port ${PORT}`
    );
});
