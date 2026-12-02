import { useState } from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { Popover } from '../Popover'

// jsdom does not implement the modal half of <dialog>; stand in for it.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

const Harness = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>launcher</button>
      <Popover isChatOpen={open} onClose={() => setOpen(false)} labelledById="t">
        <h2 id="t">chat</h2>
        <button onClick={() => setOpen(false)}>close</button>
      </Popover>
    </>
  )
}

describe('Popover', () => {
  it('returns focus to the launcher when closed from inside the dialog', () => {
    render(<Harness />)
    const launcher = screen.getByRole('button', { name: 'launcher' })
    launcher.focus()
    fireEvent.click(launcher)
    const close = screen.getByRole('button', { name: 'close' })
    close.focus()
    fireEvent.click(close)
    expect(document.activeElement).toBe(launcher)
  })

  it('returns focus to the launcher after an Escape (cancel) close', () => {
    const { container } = render(<Harness />)
    const launcher = screen.getByRole('button', { name: 'launcher' })
    launcher.focus()
    fireEvent.click(launcher)
    const dialog = container.querySelector('dialog') as HTMLDialogElement
    // The browser closes the dialog natively and drops focus, then fires cancel.
    act(() => {
      dialog.removeAttribute('open')
      ;(document.activeElement as HTMLElement | null)?.blur()
      fireEvent(dialog, new Event('cancel'))
    })
    expect(document.activeElement).toBe(launcher)
  })

  it('leaves focus alone when nothing was focused at open', () => {
    render(<Harness />)
    const launcher = screen.getByRole('button', { name: 'launcher' })
    fireEvent.click(launcher)
    fireEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(document.activeElement).toBe(document.body)
  })
})
