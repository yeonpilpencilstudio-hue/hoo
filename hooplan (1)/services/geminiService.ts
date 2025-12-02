import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CalendarEvent } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Single Event Schema Definition (Reusable)
const singleEventSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title of the event (Korean preferred unless input is English)" },
    description: { type: Type.STRING, description: "Short description if available" },
    startDate: { type: Type.STRING, description: "YYYY-MM-DD format date" },
    startTime: { type: Type.STRING, description: "HH:MM format time (24h)" },
    durationMinutes: { type: Type.INTEGER, description: "Duration in minutes, default to 60 if not specified" },
    location: { type: Type.STRING, description: "Location if specified" }
  },
  required: ["title", "startDate", "startTime"]
};

// Array Schema for Batch Creation
const eventListSchema: Schema = {
  type: Type.ARRAY,
  items: singleEventSchema
};

// Single Modification Action Schema (Reusable)
const singleModificationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    action: { type: Type.STRING, enum: ["create", "update", "delete"], description: "The action to perform" },
    targetEventId: { type: Type.STRING, description: "The ID of the event to update or delete. Null if creating." },
    eventData: { 
      type: Type.OBJECT, 
      properties: {
        title: { type: Type.STRING },
        startDate: { type: Type.STRING },
        startTime: { type: Type.STRING },
        durationMinutes: { type: Type.INTEGER },
        location: { type: Type.STRING },
        description: { type: Type.STRING }
      },
      description: "Updated event details. Required for create/update."
    }
  },
  required: ["action"]
};

// Array Schema for Batch Modification
const modificationListSchema: Schema = {
  type: Type.ARRAY,
  items: singleModificationSchema
};

export const parseNaturalLanguageEvent = async (input: string, referenceDate: Date): Promise<any[] | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
        Current Date Reference: ${referenceDate.toISOString()}.
        User Input: "${input}"
        
        Extract ALL event details based on the user input.
        The user might provide multiple events in one sentence (e.g., "Lunch tomorrow at 12 and Dinner on Friday at 7").
        Return a JSON ARRAY of objects.
        
        Rules:
        1. If the input is in Korean, the title MUST be in Korean.
        2. If the input is in English, the title can be in English.
        3. If the year is not specified, assume the current or next upcoming occurrence.
        
        Time Context Rules (unless specific time is given):
        - "아침" or "Morning" -> 09:00
        - "점심" or "Lunch" -> 12:00
        - "오후" or "Afternoon" -> 14:00
        - "저녁" or "Dinner" -> 19:00
        - "밤" or "Night" -> 21:00
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: eventListSchema,
        temperature: 0.1,
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      // Ensure it's an array
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    return null;
  } catch (error) {
    console.error("Error parsing event with Gemini:", error);
    return null;
  }
};

export const modifyNaturalLanguageEvent = async (
  input: string, 
  currentEvents: CalendarEvent[], 
  referenceDate: Date
): Promise<any[] | null> => {
  try {
    // Simplify events for context (reduce token usage)
    const eventContext = currentEvents.map(e => ({
      id: e.id,
      title: e.title,
      start: e.startTime,
      description: e.description
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
        Current Date: ${referenceDate.toISOString()}
        Existing Events: ${JSON.stringify(eventContext)}
        User Input: "${input}"

        Analyze the user's request to Modify, Delete, or Create events.
        
        Logic for time modification:
        - If the user says "delay 2 hours" (2시간 미뤄줘), ADD exactly 2 hours to the start time. Do NOT round up or add extra time.
        - If the user says "move to 3pm", change start time to 15:00.
        
        For each action required:
        1. If DELETE: find best matching ID, action="delete".
        2. If UPDATE: find ID, provide NEW details in eventData, action="update".
        3. If CREATE: action="create", provide eventData.
        
        Return a JSON ARRAY of action objects.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: modificationListSchema,
        temperature: 0.1,
      }
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      // Ensure it's an array
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    return null;

  } catch (error) {
    console.error("Error modifying event with Gemini:", error);
    return null;
  }
};
