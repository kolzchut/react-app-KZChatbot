import { act, cleanup, render, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import Chatbot from '../Chatbot'
import { TranslationProvider } from '@/contexts/TranslationContext'
import appConfig from '@/config/config.json'
import chatReducer, { selectIsLoading } from '@/store/slices/chatSlice'
import questionReducer, { setQuestion } from '@/store/slices/questionSlice'
import conversationReducer, { startNewConversation } from '@/store/slices/conversationSlice'

// question_num is the place of a question in its thread. Nothing here is mocked
// but fetch, so the count is read from what really lands in window.dataLayer.

const mockFetch = vi.mocked(global.fetch)
const STORAGE_KEY = appConfig.storageKeys.conversationState
const HOUR = 60 * 60 * 1000

const createStore = () => configureStore({
  reducer: { chat: chatReducer, question: questionReducer, conversation: conversationReducer },
})
let store: ReturnType<typeof createStore>

/** Mounts the app with an empty store, as a page load does. */
const loadPage = () => {
  cleanup()
  store = createStore()
  render(
    <Provider store={store}>
      <TranslationProvider>
        <Chatbot />
      </TranslationProvider>
    </Provider>
  )
}

const answers = (threadId: string) => () => Promise.resolve(new Response(JSON.stringify({
  llmResult: 'An answer', docs: [], conversationId: `turn-${Math.random()}`, threadId,
})))
const fails = (status = 500) => () =>
  Promise.resolve(new Response(JSON.stringify({ message: 'Refused' }), { status }))

const ask = async (response: () => Promise<Response>, text = 'A question') => {
  mockFetch.mockImplementationOnce(response)
  const calls = mockFetch.mock.calls.length
  act(() => { store.dispatch(setQuestion({ text, source: 'popup' })) })
  await waitFor(() => {
    expect(mockFetch).toHaveBeenCalledTimes(calls + 1)
    expect(selectIsLoading(store.getState() as never)).toBe(false)
  })
}

const startNew = () => act(() => {
  store.dispatch(startNewConversation({ conversationId: `new-${Math.random()}`, timestamp: Date.now() }))
})

const events = (name: string) =>
  (window.dataLayer as unknown as Record<string, unknown>[]).filter(({ event }) => event === name)
const questionNums = () => events('chatbot_question_asked').map((event) => event.question_num)

describe('question_num on the question_asked event', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    localStorage.clear()
    window.dataLayer = []
    window.KZChatbotConfig = {
      ...window.KZChatbotConfig,
      uuid: 'test-uuid',
      chatbotIsShown: true,
      maxQuestionsPerConversation: 8,
      conversationSessionTtlHours: 24,
    }
    loadPage()
  })

  afterEach(() => { vi.restoreAllMocks() })

  it('counts from 1 within a thread, with one event per question', async () => {
    await ask(answers('t1'))
    await ask(answers('t1'))
    await ask(answers('t1'))

    expect(questionNums()).toEqual([1, 2, 3])
  })

  it('starts again from 1 in a new conversation', async () => {
    await ask(answers('t1'))
    await ask(answers('t1'))
    startNew()
    await ask(answers('t2'))
    await ask(answers('t2'))

    expect(questionNums()).toEqual([1, 2, 1, 2])
  })

  it('carries on after a page reload, which restores the thread', async () => {
    await ask(answers('t1'))
    loadPage()
    await ask(answers('t1'))

    expect(questionNums()).toEqual([1, 2])
    expect(JSON.parse(mockFetch.mock.calls[1][1]?.body as string).thread_id).toBe('t1')
  })

  it('starts again from 1 when the stored thread has expired', async () => {
    await ask(answers('t1'))
    const later = Date.now() + 25 * HOUR
    vi.spyOn(Date, 'now').mockReturnValue(later)
    loadPage()
    await ask(answers('t2'))

    expect(questionNums()).toEqual([1, 1])
    expect(JSON.parse(mockFetch.mock.calls[1][1]?.body as string).thread_id).toBe('')
  })

  it('sends 1 again for a retry of a failed first question, which opens a new thread', async () => {
    await ask(fails())
    await ask(fails(403))
    await ask(answers('t1'))
    await ask(answers('t1'))
    loadPage()
    await ask(answers('t1'))

    expect(questionNums()).toEqual([1, 1, 1, 2, 3])
    expect(JSON.parse(mockFetch.mock.calls[2][1]?.body as string).thread_id).toBe('')
  })

  it('gives a retry inside a thread the next number, so no number repeats', async () => {
    await ask(answers('t1'))
    await ask(fails())
    await ask(answers('t1'))

    expect(questionNums()).toEqual([1, 2, 3])
  })

  it('reads a conversation stored before this counter existed', async () => {
    await ask(answers('t1'))
    const snapshot = JSON.parse(localStorage.getItem(STORAGE_KEY) as string)
    for (const conversation of snapshot.conversationState.conversations) {
      delete conversation.questionsBeforeThread
    }
    cleanup()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    loadPage()
    await ask(answers('t1'))

    expect(questionNums()).toEqual([1, 2])
  })

  it('sends no question event for a question refused at the conversation limit', async () => {
    window.KZChatbotConfig.maxQuestionsPerConversation = 1
    loadPage()
    await ask(answers('t1'))
    act(() => { store.dispatch(setQuestion({ text: 'One too many', source: 'popup' })) })

    await waitFor(() => expect(events('chatbot_quota_reached')).toHaveLength(1))
    expect(questionNums()).toEqual([1])
  })

  it('pushes no identifier', async () => {
    await ask(answers('t1'))

    expect(events('chatbot_question_asked')).toEqual([{
      event: 'chatbot_question_asked',
      event_action: 'question_asked',
      event_label: 'popup',
      question_index_in_conversation: 1,
      question_num: 1,
      max_questions: 8,
      source: 'popup',
    }])

    const { sessionId, conversations } = store.getState().conversation
    const pushed = JSON.stringify(window.dataLayer)
    const ids = [sessionId, 'test-uuid', 't1', ...conversations.flatMap(({ id, messages }) => [id, ...messages.map((m) => m.id)])]
    for (const id of ids) {
      expect(id).toBeTruthy()
      expect(pushed).not.toContain(`"${id}"`)
    }
  })
})
