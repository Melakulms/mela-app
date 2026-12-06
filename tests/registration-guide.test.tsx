// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import RegistrationGuide from '../src/components/RegistrationGuide'

afterEach(cleanup)

it('opens a mobile-friendly guide and navigates through registration steps', () => {
  render(<RegistrationGuide />)
  fireEvent.click(screen.getByRole('button', { name: /Need help registering/i }))
  expect(screen.getByRole('heading', { name: 'How to join MELA' })).toBeTruthy()
  expect(screen.getByText('Choose how to begin')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Next step' }))
  expect(screen.getByText('Enter your name and username')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Go to step 4/i }))
  expect(screen.getByText('Get a private Telegram code')).toBeTruthy()
  expect(screen.getByText(/does not verify your email, phone ownership or legal identity/i)).toBeTruthy()
})

it('explains the post-registration recovery code and separate protected-feature checks', () => {
  render(<RegistrationGuide />)
  fireEvent.click(screen.getByRole('button', { name: /Need help registering/i }))
  fireEvent.click(screen.getByRole('button', { name: /Go to step 8/i }))
  expect(screen.getByText('After your account is created')).toBeTruthy()
  expect(screen.getByText(/Save the recovery code shown after successful registration/i)).toBeTruthy()
  expect(screen.getByText(/Guardian consent and professional verification are separate checks/i)).toBeTruthy()
})
