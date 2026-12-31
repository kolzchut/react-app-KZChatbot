import { Message, MessageType } from '@/types';
import { ConversationItem } from './conversationTypes';

export const createConversationItem = (
  conversationId: string,
  timestamp: number,
): ConversationItem => ({
  id: conversationId,
  archived: false,
  quotaReached: false,
  questionCount: 0,
  createdAt: timestamp,
  updatedAt: timestamp,
  messages: [],
});

export const withTimestamp = (message: Message, conversationId: string): Message => ({
  ...message,
  conversationId,
  timestamp: message.timestamp || Date.now(),
});

export const incrementQuestionCount = (
  message: Message,
  questionCount: number,
): number => (message.type === MessageType.User ? questionCount + 1 : questionCount);

/**
 * The place of the next question in its thread, counting from 1.
 *
 * This is not questionCount + 1. Until an answer brings a thread id, every
 * question opens a new thread, so a retry of a failed first question is a first
 * question again. Inside a thread every question takes a number, answered or
 * not, so each number is sent once per thread.
 */
export const getNextQuestionNum = (conversation?: ConversationItem): number =>
  conversation?.threadId
    ? conversation.questionCount - (conversation.questionsBeforeThread ?? 0) + 1
    : 1;

export const hasUserQuestion = (conversation?: ConversationItem): boolean =>
  Boolean(conversation?.messages.some((item) => item.type === MessageType.User));