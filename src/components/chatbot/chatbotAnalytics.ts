// No session, thread, conversation or question identifier goes in here: one could
// link analytics to the stored questions (kolzchut/kz-infrastructure#2379).
export const createConversationPayload = (
  maxQuestions: number,
  source: string,
  questionIndex: number,
) => ({
  question_index_in_conversation: questionIndex,
  max_questions: maxQuestions,
  source,
});