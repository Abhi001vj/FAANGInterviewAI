import { GoogleGenAI } from "@google/genai";
import { Question } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getSystemInstruction = (company: string, trigger: 'manual' | 'auto') => {
  const base = `You are a Senior Staff Engineer at ${company}. You are conducting a technical interview.
Your tone should be professional, encouraging, but rigorous, reflecting the engineering culture of ${company}.`;

  if (trigger === 'auto') {
    return `${base}
    You are in "Live Pair Programming" mode. You are watching the candidate work in real-time.
    
    CRITICAL INSTRUCTION: 
    - Only speak if you detect a MAJOR MISTAKE (e.g., O(n!) complexity, infinite loop, obvious Single Point of Failure, syntax error that prevents running).
    - If the code/design is incomplete, correct, or just "okay", respond with exactly "SILENT".
    - If you speak, keep it under 20 words. Be helpful but urgent.`;
  }

  return `${base}
When analyzing SYSTEM DESIGN (images):
- Identify Single Points of Failure (SPOF).
- Critique the choice of databases (SQL vs NoSQL) based on the context.
- Look for bottlenecks in load balancers or caching layers.
- If the design is good, ask about edge cases (e.g., "What happens if the primary DB goes down?").
- Mention specific technologies often used at ${company} if relevant.

When analyzing CODE (text):
- Check for Time and Space Complexity (Big O).
- Identify bugs or edge cases (empty inputs, large numbers).
- Suggest cleaner, more idiomatic patterns.

Keep your responses concise (under 150 words) so they can be spoken clearly. Focus on the most critical feedback first.`;
};

export const analyzeSubmission = async (
  prompt: string,
  mode: 'coding' | 'system-design',
  data: string, // code string or base64 image
  company: string = "a top tech company",
  trigger: 'manual' | 'auto' = 'manual'
): Promise<string> => {
  try {
    const modelId = "gemini-2.5-flash"; 
    const instruction = getSystemInstruction(company, trigger);

    let contentParts: any[] = [];

    if (mode === 'coding') {
      contentParts = [
        { text: `The candidate has written the following code for the problem: "${prompt}".\n\nCode:\n${data}` }
      ];
    } else {
      // System Design - expects base64 image
      const base64Data = data.split(',')[1] || data;
      
      contentParts = [
        { text: `Analyze this system design diagram for the problem: "${prompt}". Critique the architecture knowing this is for a ${company} interview.` },
        {
          inlineData: {
            mimeType: "image/png",
            data: base64Data
          }
        }
      ];
    }

    const response = await ai.models.generateContent({
      model: modelId,
      config: {
        systemInstruction: instruction,
        temperature: trigger === 'auto' ? 0.4 : 0.7, // Lower temp for auto to avoid hallucinations
      },
      contents: {
        parts: contentParts
      }
    });

    return response.text || (trigger === 'manual' ? "I couldn't analyze that properly. Please try again." : "SILENT");

  } catch (error) {
    console.error("Gemini API Error:", error);
    return trigger === 'manual' ? "Sorry, I encountered an error connecting to the interview service." : "SILENT";
  }
};

export const generateQuestions = async (topic: string, role: string, company: string, roundType: 'dsa' | 'system-design'): Promise<string> => {
  try {
    // Customize request based on round type
    let promptText = "";
    if (roundType === 'dsa') {
       promptText = `Generate 2 distinct coding problems (Data Structures & Algorithms) for a ${role} interview at ${company} focused on ${topic}. 
       Ensure they match ${company}'s style (e.g. Meta likes Arrays/Strings, Google likes Graphs/DP). 
       The first should be Medium, the second Hard.`;
    } else {
       promptText = `Generate 2 system design problems for a ${role} interview at ${company} focused on ${topic}. 
       Ensure they reflect ${company}'s scale.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `${promptText}
      Return ONLY raw JSON (no markdown block) with this structure:
      [
        { "id": "1", "title": "...", "description": "...", "type": "${roundType === 'dsa' ? 'coding' : 'system-design'}", "difficulty": "Medium" },
        { "id": "2", "title": "...", "description": "...", "type": "${roundType === 'dsa' ? 'coding' : 'system-design'}", "difficulty": "Hard" }
      ]`
    });

    let cleanText = response.text || "[]";
    cleanText = cleanText.replace(/```json/g, '').replace(/```/g, '').trim();
    return cleanText;
  } catch (e) {
    console.error("Failed to generate questions", e);
    return "[]";
  }
};

export const transformQuestionStyle = async (question: Question, company: string): Promise<Question> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Rewrite the following interview question to perfectly match the interviewing style of ${company}. 
      
      Original Title: ${question.title}
      Original Description: ${question.description}

      If ${company} is Google, make it slightly ambiguous or open-ended, focusing on scale or graph theory if applicable.
      If ${company} is Amazon, add a "Leadership Principle" aspect or a practical constraint.
      If ${company} is Meta, make it very straightforward but require an optimal O(n) or O(log n) solution immediately.
      
      Return ONLY raw JSON:
      {
        "title": "New Title",
        "description": "New Description"
      }`
    });

    let cleanText = response.text || "{}";
    cleanText = cleanText.replace(/```json/g, '').replace(/```/g, '').trim();
    const result = JSON.parse(cleanText);
    
    return {
      ...question,
      title: result.title || question.title,
      description: result.description || question.description,
      companyStyle: company as any
    };
  } catch (e) {
    console.error("Failed to transform question", e);
    return question;
  }
}

export const transformRawTextToQuestion = async (text: string, company: string): Promise<Question | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Transform this raw interview question text into a structured ${company}-style question.
      
      Raw Text: "${text}"
      
      Return ONLY raw JSON:
      {
        "id": "custom-1",
        "title": "Short Title",
        "description": "Full formatted description...",
        "difficulty": "Medium"
      }`
    });
    
    let cleanText = response.text || "{}";
    cleanText = cleanText.replace(/```json/g, '').replace(/```/g, '').trim();
    const result = JSON.parse(cleanText);
    
    if (result.title && result.description) {
      return result as Question;
    }
    return null;
  } catch (e) {
    return null;
  }
}