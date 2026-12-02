import { render, fireEvent, act } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { TranslationProvider } from '@/contexts/TranslationContext'
import ChatArea from '../ChatArea'
import { Popover } from '@/components/ui/Popover'
import chatSlice, { closeChat, selectIsChatOpen, setLoading } from '@/store/slices/chatSlice'
import questionSlice from '@/store/slices/questionSlice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'

vi.mock('@/lib/analytics', () => ({
  pushAnalyticsEvent: vi.fn()
}))

// jsdom lets a disabled control take focus; browsers do not. Make the input
// behave like a browser one so a disabled box shows up as lost focus.
const realFocus = HTMLInputElement.prototype.focus
beforeAll(() => {
  HTMLInputElement.prototype.focus = function (this: HTMLInputElement, options?: FocusOptions) {
    if (this.disabled) return
    realFocus.call(this, options)
  }
})
afterAll(() => {
  HTMLInputElement.prototype.focus = realFocus
})

// jsdom does not implement the modal half of <dialog>; stand in for it.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

const Dialog = () => {
  const dispatch = useAppDispatch()
  const isChatOpen = useAppSelector(selectIsChatOpen)
  return (
    <Popover isChatOpen={isChatOpen} onClose={() => dispatch(closeChat())} labelledById="t">
      <h2 id="t">chat</h2>
    </Popover>
  )
}

const setup = () => {
  const store = configureStore({ reducer: { chat: chatSlice, question: questionSlice } })
  const { container } = render(
    <Provider store={store}>
      <TranslationProvider>
        <ChatArea />
        <Dialog />
      </TranslationProvider>
    </Provider>
  )
  const input = container.querySelector('input[name="question"]') as HTMLInputElement
  const dialog = container.querySelector('dialog') as HTMLDialogElement
  return { store, input, dialog }
}

// What the browser does on Escape: close the dialog natively, drop focus,
// then fire `cancel`.
const pressEscape = (dialog: HTMLDialogElement) => {
  act(() => {
    dialog.removeAttribute('open')
    ;(document.activeElement as HTMLElement | null)?.blur()
    fireEvent(dialog, new Event('cancel'))
  })
}

describe('ChatArea question box focus', () => {
  it('keeps focus on the question box when it opens the chat', () => {
    const { input, dialog } = setup()
    input.focus()
    fireEvent.change(input, { target: { value: 'question' } })
    fireEvent.submit(input.form as HTMLFormElement)

    expect(dialog).toHaveAttribute('open')
    // A browser blurs a control the moment it becomes disabled.
    expect(input).not.toBeDisabled()
    expect(document.activeElement).toBe(input)
  })

  it('returns focus to the question box after Escape, even while an answer is loading', () => {
    const { store, input, dialog } = setup()
    input.focus()
    fireEvent.change(input, { target: { value: 'question' } })
    fireEvent.submit(input.form as HTMLFormElement)
    act(() => {
      store.dispatch(setLoading(true))
    })

    pressEscape(dialog)

    expect(store.getState().chat.isChatOpen).toBe(false)
    expect(input).not.toBeDisabled()
    expect(document.activeElement).toBe(input)
  })

  it('returns focus to the question box after Escape once the answer is in', () => {
    const { input, dialog } = setup()
    input.focus()
    fireEvent.change(input, { target: { value: 'question' } })
    fireEvent.submit(input.form as HTMLFormElement)

    pressEscape(dialog)

    expect(document.activeElement).toBe(input)
  })

  it('does not take a question from the box while the chat is open', () => {
    const { store, input } = setup()
    input.focus()
    fireEvent.change(input, { target: { value: 'first' } })
    fireEvent.submit(input.form as HTMLFormElement)
    expect(store.getState().question.question).toBe('first')

    fireEvent.change(input, { target: { value: 'second' } })
    fireEvent.submit(input.form as HTMLFormElement)
    expect(store.getState().question.question).toBe('first')
  })
})
