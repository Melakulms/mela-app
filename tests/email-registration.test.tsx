// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { I18nProvider } from '../src/i18n'
import Register from '../src/pages/Register'

const mocks = vi.hoisted(() => ({ registerUser: vi.fn(), registerBetaUser: vi.fn() }))
vi.mock('../src/lib/auth', () => ({ registerUser: mocks.registerUser, registerBetaUser: mocks.registerBetaUser }))

beforeEach(() => { vi.resetAllMocks(); localStorage.removeItem('mela_language'); window.history.replaceState(null, '', '/mela-app/?signup=email') })
afterEach(() => { cleanup(); localStorage.removeItem('mela_language'); window.history.replaceState(null, '', '/mela-app/') })

function continueStep() { fireEvent.click(screen.getByRole('button', { name: 'Continue' })) }
function fillEmailForm() {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'MELA Learner' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: ' Learner@Example.com ' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'A long test passphrase 2026' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'A long test passphrase 2026' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Age group (required)'), { target: { value: '18_plus' } })
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Terms of Service (required)"))
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Privacy Notice (required)"))
}

it('shows a simple first step and reveals contact details only after continuing', () => {
  render(<I18nProvider><Register onSwitchToLogin={vi.fn()} /></I18nProvider>)
  expect(screen.getByLabelText('Full name')).toBeTruthy()
  expect(screen.getByLabelText('Email address').closest('.field')?.hasAttribute('hidden')).toBe(true)
  continueStep()
  expect(screen.getByLabelText('Email address')).toBeTruthy()
  expect(screen.getByLabelText('I am registering as')).toBeTruthy()
  expect(screen.getByLabelText('Password').closest('.field')?.hasAttribute('hidden')).toBe(true)
})

it('creates a family email account through the four guided steps', async () => {
  const onRegistered = vi.fn()
  mocks.registerUser.mockResolvedValue({ data: { user: { id: 'test' }, session: null }, error: null })
  render(<I18nProvider><Register onSwitchToLogin={vi.fn()} onRegistered={onRegistered} /></I18nProvider>)
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'MELA Learner' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: ' Learner@Example.com ' } })
  fireEvent.change(screen.getByLabelText('I am registering as'), { target: { value: 'parent' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'A long test passphrase 2026' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'A long test passphrase 2026' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Age group (required)'), { target: { value: '18_plus' } })
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Terms of Service (required)"))
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Privacy Notice (required)"))
  fireEvent.click(document.querySelector('form button[type="submit"]')!)
  await waitFor(() => expect(mocks.registerUser).toHaveBeenCalledWith({
    email: 'learner@example.com', fullName: 'MELA Learner', password: 'A long test passphrase 2026',
    role: 'parent', ageBand: '18_plus', acceptedTerms: true, acceptedPrivacy: true, marketingConsent: false,
  }))
  expect(onRegistered).toHaveBeenCalledWith('learner@example.com')
  expect(mocks.registerBetaUser).not.toHaveBeenCalled()
})

it('validates password confirmation before allowing the final step', () => {
  render(<I18nProvider><Register onSwitchToLogin={vi.fn()} /></I18nProvider>)
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'MELA Learner' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'learner@example.com' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'A long test passphrase 2026' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Mismatch passphrase 2026' } })
  continueStep()
  expect(screen.getByRole('alert').textContent).toContain('do not match')
})

it('offers invitation registration after a mail delivery failure', async () => {
  mocks.registerUser.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'Error sending confirmation email' } })
  render(<I18nProvider><Register onSwitchToLogin={vi.fn()} /></I18nProvider>)
  fillEmailForm()
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect((await screen.findByRole('alert')).textContent).toContain('MELA could not send a confirmation email')
  expect(screen.getByRole('button', { name: 'Register with an invitation code' })).toBeTruthy()
})

it('keeps the four account types available on the contact-details step', () => {
  render(<I18nProvider><Register onSwitchToLogin={vi.fn()} /></I18nProvider>)
  continueStep()
  const role = screen.getByLabelText('I am registering as') as HTMLSelectElement
  expect(Array.from(role.options).map(option => option.value)).toEqual(['student', 'parent', 'teacher', 'company'])
  expect(screen.queryByRole('option', { name: /admin/i })).toBeNull()
})
