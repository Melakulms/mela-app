// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { I18nProvider } from '../src/i18n'
import Register from '../src/pages/Register'

const mocks = vi.hoisted(() => ({ registerBetaUser: vi.fn(), registerUser: vi.fn() }))
vi.mock('../src/lib/auth', () => ({ registerBetaUser: mocks.registerBetaUser, registerUser: mocks.registerUser }))

beforeEach(() => { vi.resetAllMocks(); window.history.replaceState(null, '', '/mela-app/'); localStorage.removeItem('mela_language') })
afterEach(() => { cleanup(); localStorage.removeItem('mela_language') })

function continueStep() { fireEvent.click(screen.getByRole('button', { name: 'Continue' })) }
function openForm() {
  const view = render(<I18nProvider><Register onSwitchToLogin={vi.fn()} /></I18nProvider>)
  return view
}
function reachAccountDetails(name = 'MELA Test') {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: name } })
  continueStep()
}

it('requires a name before showing account details', () => {
  openForm()
  continueStep()
  expect(screen.getByRole('alert').textContent).toContain('Please enter your full name')
  expect(screen.getByLabelText('Username').closest('.field')?.hasAttribute('hidden')).toBe(true)
  expect(mocks.registerBetaUser).not.toHaveBeenCalled()
})

it.each([
  ['student', 'Student / learner'],
  ['parent', 'Parent / family or guardian'],
  ['teacher', 'Teacher / educator'],
  ['company', 'Employer / organization'],
] as const)('shows the %s role in step two and carries it to Telegram verification', (value, label) => {
  openForm()
  reachAccountDetails()
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'mela.test' } })
  fireEvent.change(screen.getByLabelText('Account type (required)'), { target: { value } })
  expect(screen.getByRole('option', { name: label })).toBeTruthy()
  continueStep()
  expect(screen.getByRole('link', { name: 'Get Telegram verification code' })).toBeTruthy()
  expect(screen.getByLabelText('access code', { exact: false })).toBeTruthy()
})

it('provides the copyable Telegram command only after username and role are selected', () => {
  openForm()
  reachAccountDetails()
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'mela.learner' } })
  fireEvent.change(screen.getByLabelText('Account type (required)'), { target: { value: 'student' } })
  continueStep()
  const command = screen.getByLabelText('Manual Telegram command') as HTMLInputElement
  expect(command.readOnly).toBe(true)
  expect(command.value).toBe('/register mela.learner student')
  expect((screen.getByRole('link', { name: 'Get Telegram verification code' }) as HTMLAnchorElement).href).toContain('start=reg_student_')
})

it('submits a fully completed guided invitation registration', async () => {
  openForm()
  reachAccountDetails()
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'mela.test' } })
  fireEvent.change(screen.getByLabelText('Account type (required)'), { target: { value: 'student' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('access code', { exact: false }), { target: { value: 'test-invite-token-not-real' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'SecurePassword123' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'SecurePassword123' } })
  continueStep()
  fireEvent.change(screen.getByLabelText('Age group (required)'), { target: { value: '18_plus' } })
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Terms of Service (required)"))
  fireEvent.click(screen.getByLabelText("I acknowledge MELA's Privacy Notice (required)"))
  mocks.registerBetaUser.mockResolvedValueOnce({ created: true, username: 'mela.test', role: 'student', recovery_code: 'MELA-R-test', recovery_notice: 'Save code' })
  fireEvent.click(screen.getByRole('button', { name: 'Create MELA account' }))
  await waitFor(() => expect(mocks.registerBetaUser).toHaveBeenCalledWith(expect.objectContaining({
    role: 'student', username: 'mela.test', accessCode: 'test-invite-token-not-real',
    ageBand: '18_plus', acceptedTerms: true, acceptedPrivacy: true, marketingConsent: false,
  })))
})

it('keeps the registration screen focused on account creation', () => {
  openForm()
  expect(screen.queryByRole('link', { name: 'Open free study library' })).toBeNull()
  expect(screen.queryByText(/free maths practice/i)).toBeNull()
  expect(screen.queryByText(/AI foundations handbook/i)).toBeNull()
  expect(screen.queryByRole('link', { name: /settings|downloads/i })).toBeNull()
  expect(mocks.registerBetaUser).not.toHaveBeenCalled()
})
