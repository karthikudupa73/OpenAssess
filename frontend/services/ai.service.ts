import api from "./api";

export interface GenerateAIQuestionsRequest {
  topic: string;
  topic_id?: number;
  difficulty?: string;
  count?: number;
  save_to_db?: boolean;
  exam_module?: string | null;
}

export interface GeneratedQuestion {
  text: string;
  options: string[];
  correct_option: string;
  explanation: string;
  difficulty: string;
}

export const aiService = {
  async generateAIQuestions(data: GenerateAIQuestionsRequest): Promise<GeneratedQuestion[]> {
    const response = await api.post<{ questions: any[]; count: number }>("/ai/generate-questions", data);
    // Map backend response structure to frontend expected structure
    return response.data.questions.map((q: any) => ({
      text: q.question,
      options: q.options,
      correct_option: q.answer,
      explanation: q.explanation,
      difficulty: data.difficulty || "medium"
    }));
  }
};
